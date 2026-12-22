/**
 * A ckBTC-style token ledger on the network of the realm `realms local start` runs: DFINITY's ICRC-1 ledger, the code
 * ckBTC runs, at a release pinned by its sha256. It is created next to the realm's own canisters, from the realm's
 * project folder, as the realm's throwaway local identity, which the ledger's first block gives its whole supply.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { localStatus } from '../../../_shared/testing/e2e/local-realm';

const LEDGER_URL =
  'https://github.com/dfinity/ic/releases/download/ledger-suite-icrc-2025-02-27/ic-icrc1-ledger.wasm.gz';
const LEDGER_SHA256 = 'dca85fc694c18181b5c67c93194a7fc72f00226f3b54ac6e4630a9dfe8187503';
const LEDGER_WASM = path.join(__dirname, '.cache', 'ic-icrc1-ledger-2025-02-27.wasm.gz');

export const SYMBOL = 'ckBTC';
export const DECIMALS = 8;
export const FEE = 10; // the ledger's fee on every transfer, in base units
export const SUPPLY = 100 * 10 ** DECIMALS; // what the local identity holds from the start

function realmsHome(): string {
  return process.env.REALMS_HOME || path.join(homedir(), '.realms');
}

/** The folder of the icp project `realms local start` writes: its network is the realm's. */
function localHome(): string {
  return process.env.REALMS_LOCAL_HOME || path.join(realmsHome(), 'local');
}

/** The icp `realms local start` uses: the one it installed into ~/.realms/tools, or the one on the PATH. */
function icpBin(): string {
  const installed = path.join(realmsHome(), 'tools', 'node_modules', '.bin', 'icp');
  return process.env.ICP_BIN || (existsSync(installed) ? installed : 'icp');
}

function icp(args: string[]): string {
  const { identity } = localStatus() as unknown as { identity: string };
  return execFileSync(icpBin(), [...args, '-n', 'local', '--identity', identity], {
    cwd: localHome(),
    encoding: 'utf8',
    env: { ...process.env, DO_NOT_TRACK: '1' },
  }).trim();
}

async function ledgerWasm(): Promise<string> {
  const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  if (existsSync(LEDGER_WASM) && sha(LEDGER_WASM) === LEDGER_SHA256) return LEDGER_WASM;
  const reply = await fetch(LEDGER_URL);
  if (!reply.ok) throw new Error(`${LEDGER_URL}: HTTP ${reply.status}`);
  mkdirSync(path.dirname(LEDGER_WASM), { recursive: true });
  const part = `${LEDGER_WASM}.part`;
  writeFileSync(part, Buffer.from(await reply.arrayBuffer()));
  const got = sha(part);
  if (got !== LEDGER_SHA256) throw new Error(`${LEDGER_URL}: sha256 ${got}, expected ${LEDGER_SHA256}`);
  renameSync(part, LEDGER_WASM);
  return LEDGER_WASM;
}

function account(owner: string, subaccountHex?: string): string {
  const sub = subaccountHex
    ? `opt blob "${subaccountHex.replace(/../g, (byte) => `\\${byte}`)}"`
    : 'null : opt blob';
  return `record { owner = principal "${owner}"; subaccount = ${sub} }`;
}

/** The number of a reply such as `(25_000_000 : nat)`, or the `Ok` of `(variant { Ok = 3 : nat })`. */
function natOf(reply: string, context: string): number {
  if (/Err\s*=/.test(reply)) throw new Error(`${context}: ${reply}`);
  const m = reply.match(/(\d[\d_]*)\s*:\s*nat/);
  if (!m) throw new Error(`${context}: no number in ${reply}`);
  return Number(m[1].replace(/_/g, ''));
}

/** Create and install the ledger; returns its canister id. */
export async function deployLedger(): Promise<string> {
  const wasm = await ledgerWasm();
  const { principal } = localStatus() as unknown as { principal: string };
  const id = icp(['canister', 'create', '--detached', '-q']).split('\n').pop()!.trim();
  // Typed in full: the canister has no interface yet for icp to read the types from, and a bare number is an int.
  const init =
    '(variant { Init = record { ' +
    'minting_account = record { owner = principal "aaaaa-aa"; subaccount = null : opt blob }; ' +
    `transfer_fee = ${FEE} : nat; token_symbol = "${SYMBOL}"; token_name = "ckBTC (local test)"; ` +
    `decimals = opt (${DECIMALS} : nat8); metadata = vec {}; ` +
    `initial_balances = vec { record { ${account(principal)}; ${SUPPLY} : nat } }; ` +
    'feature_flags = opt record { icrc2 = true }; ' +
    'archive_options = record { num_blocks_to_archive = 1000 : nat64; trigger_threshold = 2000 : nat64; ' +
    `controller_id = principal "${principal}" } ` +
    '} })';
  icp(['canister', 'install', id, '--wasm', wasm, '--mode', 'install', '--args', init, '--yes']);
  return id;
}

/** Pay `amount` from the local identity to `owner` (and `subaccountHex`); returns the block index. */
export function pay(ledger: string, owner: string, amount: number, subaccountHex?: string): number {
  const arg =
    `(record { to = ${account(owner, subaccountHex)}; amount = ${amount}; fee = null; memo = null; ` +
    'from_subaccount = null; created_at_time = null })';
  return natOf(icp(['canister', 'call', ledger, 'icrc1_transfer', arg]), 'icrc1_transfer');
}

/** What the account of `owner` (and `subaccountHex`) holds on the ledger, in base units. */
export function balanceOf(ledger: string, owner: string, subaccountHex?: string): number {
  return natOf(
    icp(['canister', 'call', ledger, 'icrc1_balance_of', `(${account(owner, subaccountHex)})`, '--query']),
    'icrc1_balance_of',
  );
}
