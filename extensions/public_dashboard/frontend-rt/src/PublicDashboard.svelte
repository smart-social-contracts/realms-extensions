<script lang="ts">
	import { onMount, tick } from 'svelte';
	import {
		CUSTOM_BACKGROUND,
		CUSTOM_LOGO,
		firstLoadableImage,
		resolvePublicAssetUrl,
	} from '../../../_shared/frontend/branding';
	import { loadExtensionI18n, t } from './lib/i18n';
	import { fallbackAvatar } from './avatar';
	import { activeLabel, memberCount, membersLabel, realmStatus, registrationLabel } from './status';

	let { ctx }: { ctx: any } = $props();

	let i18nTick = $state(0);

	$effect(() => {
		const localeStore = ctx?.locale;
		if (!localeStore?.subscribe) {
			void loadExtensionI18n('en').then(() => {
				i18nTick++;
			});
			return;
		}
		const unsub = localeStore.subscribe((loc: string | null | undefined) => {
			void loadExtensionI18n(loc || 'en').then(() => {
				i18nTick++;
			});
		});
		return unsub;
	});

	let statusData: any = $state(null);
	let realmData: any = $state(null);
	let brandingLogo = $state(CUSTOM_LOGO);
	let brandingBackground = $state(CUSTOM_BACKGROUND);
	/** The realm's cover once it has loaded; '' when the realm has none. Without one the hero is a plain header. */
	let heroCover = $state('');
	/** False until the cover has been looked for: no hero is drawn before, so the page never jumps. */
	let coverChecked = $state(false);

	// A CSS background that fails to load leaves a blank screen and says nothing: try it as an image first.
	async function checkCover(wanted: string) {
		const cover = await firstLoadableImage([wanted]);
		if (brandingBackground !== wanted) return;
		heroCover = cover;
		coverChecked = true;
	}

	$effect(() => {
		void checkCover(brandingBackground);
	});
	let brandingPrimary = $state('#111827');
	let lifecycleData: any = $state({});
	let lifecycleStageIndex = $state(0);
	let dashboardConfig: any = $state({});
	let departments: string[] = $state([]);
	// The realm's own departments (realm_numbers), with their descriptions, for anyone (29 Nov 2026).
	let departmentRows: { name: string; description?: string }[] = $state([]);
	let now = $state(Date.now());
	let zones: any[] = $state([]);
	let latestUsers: any[] = $state([]);
	let loading = $state(true);
	let mapContainer: HTMLDivElement | undefined = $state();
	let scaleStatus: any = $state(null);
	let myQuarterId = $state('');

	const STAGES = ['alpha', 'beta', 'production', 'deprecation', 'terminated'] as const;
	const STAGE_THEMES: Record<string, { bg: string; border: string; accent: string; dot: string; text: string }> = {
		alpha: { bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb', dot: '#3b82f6', text: '#1e40af' },
		beta: { bg: '#fffbeb', border: '#fde68a', accent: '#d97706', dot: '#f59e0b', text: '#92400e' },
		production: { bg: '#ecfdf5', border: '#a7f3d0', accent: '#059669', dot: '#10b981', text: '#065f46' },
		deprecation: { bg: '#fff7ed', border: '#fed7aa', accent: '#ea580c', dot: '#f97316', text: '#9a3412' },
		terminated: { bg: '#f9fafb', border: '#e5e7eb', accent: '#6b7280', dot: '#9ca3af', text: '#374151' },
	};

	/** A realm read operation's reply, or null when it fails or is not available to the caller. */
	async function read(name: string, args: Record<string, unknown> = {}): Promise<any> {
		try {
			const reply = await ctx.backend.read(name, args);
			if (reply?.ok) return reply;
			console.warn(`${name}:`, reply?.error);
		} catch (e) {
			console.warn(`${name} failed:`, e);
		}
		return null;
	}

	async function loadData() {
		loading = true;
		try {
			// realm_info, quarter_directory, scale_status and realm_numbers are public; user_list and land_map need
			// the viewer's data rights. realm_numbers carries the zones the realm defined (as its registry listing shows
			// them) and its departments, so a visitor sees those too; land_map is the fallback of an older realm.
			const [info, directory, scale, numbers, users, map] = await Promise.all([
				read('realm_info'),
				read('quarter_directory'),
				read('scale_status'),
				read('realm_numbers'),
				read('user_list', { from: 1, count: 50 }),
				read('land_map', { from: 1, count: 200 }),
			]);

			if (info?.realm) {
				realmData = info.realm;
				brandingLogo = resolvePublicAssetUrl(realmData.logo_url, brandingLogo);
				brandingBackground = resolvePublicAssetUrl(realmData.background_image_url, brandingBackground);
				if (typeof realmData.primary_color === 'string' && realmData.primary_color) {
					brandingPrimary = realmData.primary_color;
				}
			}
			// Known before the page is first drawn: a cover makes a full-screen hero, none a short header.
			await checkCover(brandingBackground);
			const quarters = ((directory?.quarters || []) as any[]).map((q) => ({
				canister_id: q.id,
				name: q.name,
				index: q.index,
				population: q.population,
				status: q.status,
				is_capital: Boolean(q.capital),
			}));
			statusData = realmStatus(realmData, quarters, numbers);
			if (scale) {
				scaleStatus = { auto_scale_enabled: scale.enabled, threshold: scale.scale_at, n: scale.capacity };
			}
			latestUsers = ((users?.users || []) as any[]).map((u) => ({ id: u.id, name: u.nickname }));
			zones = ((numbers?.zones?.length ? numbers.zones : map?.zones || []) as any[]).filter((z) => z.h3_index);
			departmentRows = ((numbers?.departments || []) as any[]).filter((dep) => dep?.name);

			await loadLifecycleData(ctx.backend);
			const self = await read('me');
			myQuarterId = self?.user?.home_quarter || '';
		} finally {
			loading = false;
		}
	}

	function parseExtensionResponse(raw: any) {
		const envelope = typeof raw === 'string' ? JSON.parse(raw) : raw;
		return envelope?.response
			? typeof envelope.response === 'string'
				? JSON.parse(envelope.response)
				: envelope.response
			: envelope;
	}

	async function loadLifecycleData(backend: any) {
		try {
			const raw = await backend.extension_sync_call('realm_settings', 'get_realm_stage', '{}');
			const res = parseExtensionResponse(raw);
			if (res?.success && res?.data) {
				lifecycleData = res.data.lifecycle || {};
				lifecycleStageIndex = res.data.stage_index ?? Math.max(0, STAGES.indexOf(res.data.stage || 'alpha'));
				dashboardConfig = res.data.dashboard || {};
				departments = res.data.departments || departmentRows.map((dep) => dep.name);
				return;
			}
		} catch (e) {
			console.warn('get_realm_stage failed, using status fallback:', e);
		}

		const stage = statusData?.realm_stage || realmData?.status || 'alpha';
		lifecycleStageIndex = Math.max(0, STAGES.indexOf(stage));
		departments = departmentRows.map((dep) => dep.name);
		// The realm reports no critical mass here: none is shown (a built-in 10,000 used to stand in for it).
		lifecycleData = {
			registered_users: Number(statusData?.users_count || 0),
			deposits_locked: stage !== 'alpha',
			land_acquired: ['production', 'deprecation', 'terminated'].includes(stage),
			infrastructure_ready: ['production', 'deprecation', 'terminated'].includes(stage),
			providers_ready: ['production', 'deprecation', 'terminated'].includes(stage),
			history: [],
		};
	}

	const INFLUENCE_RINGS = 3;

	async function loadScript(url: string, globalName: string): Promise<any> {
		if ((window as any)[globalName]) return (window as any)[globalName];
		const resp = await fetch(url);
		const code = await resp.text();
		(0, eval)(code);
		return (window as any)[globalName];
	}

	async function loadStylesheet(url: string) {
		if (document.querySelector(`link[href="${url}"]`)) return;
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = url;
		document.head.appendChild(link);
		await new Promise((r) => { link.onload = r; link.onerror = r; });
	}

	async function addBasemap(L: any, map: any) {
		try {
			// maplibre-gl 6 ships ES modules only; 5.x is the last UMD build loadScript can eval.
			await loadStylesheet('https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css');
			await loadScript('https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js', 'maplibregl');
			await loadScript(
				'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js',
				'MaplibreGLLeaflet',
			);
			L.maplibreGL({ style: 'https://tiles.openfreemap.org/styles/positron' }).addTo(map);
		} catch (e) {
			console.warn('OpenFreeMap basemap failed, using OpenStreetMap tiles:', e);
			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
				maxZoom: 19,
			}).addTo(map);
		}
	}

	async function initMap() {
		if (!mapContainer || zones.length === 0) return;

		await loadStylesheet('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');

		const L = await loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'L');
		const h3 = await loadScript('https://unpkg.com/h3-js@4.2.1/dist/h3-js.umd.js', 'h3');
		const { cellToBoundary, gridDisk } = h3;

		const map = L.map(mapContainer).setView([20, 0], 2);
		await addBasemap(L, map);

		const allLatLngs: [number, number][] = [];
		const renderedHexes = new Set<string>();

		for (const zone of zones) {
			if (!zone.h3_index) continue;
			try {
				const disk = gridDisk(zone.h3_index, INFLUENCE_RINGS);
				for (const hexIndex of disk) {
					if (renderedHexes.has(hexIndex)) continue;
					renderedHexes.add(hexIndex);

					const boundary = cellToBoundary(hexIndex);
					const latLngs: [number, number][] = boundary.map(
						(c: number[]) => [c[0], c[1]] as [number, number],
					);

					const isCenter = hexIndex === zone.h3_index;
					const opacity = isCenter ? 0.45 : 0.15;
					const weight = isCenter ? 2 : 0.8;

					L.polygon(latLngs, {
						color: '#4338ca',
						weight,
						fillColor: '#6366f1',
						fillOpacity: opacity,
					}).addTo(map);

					const center = h3.cellToLatLng(hexIndex);
					const marker = L.circleMarker(center, {
						radius: 8,
						fillColor: '#6366f1',
						color: '#fff',
						weight: 2,
						fillOpacity: 0.9,
					}).addTo(map);
					const name = zone.name || zone.h3_index || '';
					const desc = zone.description || '';
					marker.bindPopup(`<strong>${name}</strong>${desc ? '<br/>' + desc : ''}`);

					if (isCenter) {
						latLngs.forEach((c) => allLatLngs.push(c));
					}
				}
			} catch {
				// Invalid h3_index: skip. Geometry is frontend-only now.
			}
		}

		if (allLatLngs.length > 0) {
			// A city's districts are a few kilometres across: zoom in to them (at 5 they were one dot on a continent).
			map.fitBounds(L.latLngBounds(allLatLngs), { padding: [40, 40], maxZoom: 12 });
		}
	}

	let kpiCards = $derived(
		statusData
			? [
					{ label: membersLabel(statusData), value: Number(statusData.users_count), color: '#3b82f6', icon: 'users' },
					{ label: activeLabel(statusData.active_since, now / 1000), value: Number(statusData.active_count), color: '#6366f1', icon: 'users' },
					{ label: 'Proposals', value: Number(statusData.proposals_count), color: '#f59e0b', icon: 'proposal' },
					{ label: 'Votes', value: Number(statusData.votes_count), color: '#10b981', icon: 'vote' },
					{ label: 'Departments', value: departmentRows.length || NaN, color: '#8b5cf6', icon: 'org' },
					{ label: 'Zones', value: zones.length, color: '#06b6d4', icon: 'zone' },
					{ label: 'Open calls for tenders', value: Number(statusData.tenders_open), color: '#f43f5e', icon: 'transfer' },
					{ label: 'Court cases', value: Number(statusData.cases_count), color: '#64748b', icon: 'proposal' },
				].filter((card) => Number.isFinite(card.value))
			: [],
	);

	function localizedStageLabel(stage: string): string {
		void i18nTick;
		const key = `stage_${stage}`;
		const label = t(key);
		return label !== key ? label : stage;
	}

	function localizedStageDescription(stage: string): string {
		void i18nTick;
		const key = `stage_${stage}_desc`;
		const desc = t(key);
		return desc !== key ? desc : '';
	}

	let realmStage = $derived(statusData?.realm_stage || realmData?.status || 'alpha');
	let stageTheme = $derived(STAGE_THEMES[realmStage] || STAGE_THEMES.alpha);
	let stageLabel = $derived(localizedStageLabel(realmStage));
	let stageDescription = $derived(localizedStageDescription(realmStage));
	// A demo realm's simulated head count (realm_numbers.members_simulated) stands for the members everywhere on the page.
	let members = $derived(memberCount(lifecycleData, statusData));
	let stageProgressPct = $derived(
		lifecycleData.critical_mass
			? Math.min(100, Math.round((members / lifecycleData.critical_mass) * 100))
			: 0,
	);
	let registrationOpen = $derived(Boolean(statusData?.open_registration ?? realmData?.open_registration));
	let quartersList = $derived((statusData?.quarters || []) as any[]);
	let quarterCount = $derived(quartersList.length);
	let myQuarter = $derived(
		myQuarterId ? quartersList.find((q: any) => q.canister_id === myQuarterId) : null,
	);
	let myQuarterLabel = $derived(
		myQuarter
			? `#${myQuarter.index ?? 0} ${myQuarter.name}`
			: myQuarterId
				? 'your quarter'
				: quartersList.find((q: any) => q.is_capital)
					? `#${quartersList.find((q: any) => q.is_capital).index ?? 0} ${quartersList.find((q: any) => q.is_capital).name}`
					: '',
	);
	let showQuartersCard = $derived(quarterCount > 1 || Boolean(scaleStatus?.auto_scale_enabled));

	let dashboardSections: string[] = $derived(dashboardConfig?.public?.sections || []);
	let goLiveRemaining = $derived.by(() => {
		const target = lifecycleData.go_live_target ? new Date(lifecycleData.go_live_target).getTime() : NaN;
		const diff = target - now;
		if (!Number.isFinite(target) || diff <= 0) return null;
		return {
			days: Math.floor(diff / 86400000),
			hours: Math.floor((diff % 86400000) / 3600000),
			minutes: Math.floor((diff % 3600000) / 60000),
			seconds: Math.floor((diff % 60000) / 1000),
		};
	});

	let kpiVisible = $state(false);
	let animatedValues: number[] = $state([]);

	function animateCountUp() {
		if (kpiCards.length === 0) return;
		animatedValues = kpiCards.map(() => 0);
		kpiVisible = true;
		const duration = 1200;
		const fps = 60;
		const totalFrames = Math.round(duration / (1000 / fps));
		let frame = 0;

		function step() {
			frame++;
			const progress = frame / totalFrames;
			const ease = 1 - Math.pow(1 - progress, 3);
			animatedValues = kpiCards.map((card) => Math.round(card.value * ease));
			if (frame < totalFrames) requestAnimationFrame(step);
		}
		requestAnimationFrame(step);
	}

	let showOverlay = $state(false);

	/** A member holds at least one profile; a visitor, signed in or not, holds none. */
	let isMember = $state(false);

	$effect(() => {
		const unsub = ctx.userProfiles?.subscribe?.((profiles: unknown) => {
			isMember = Array.isArray(profiles) && profiles.length > 0;
		});
		return () => unsub?.();
	});

	$effect(() => {
		const unsub = ctx.realmInfo?.subscribe?.((info: any) => {
			if (!info || typeof info !== 'object') return;
			brandingLogo = resolvePublicAssetUrl(info.logoUrl, brandingLogo);
			brandingBackground = resolvePublicAssetUrl(info.backgroundImageUrl, brandingBackground);
			if (typeof info.primaryColor === 'string' && info.primaryColor) {
				brandingPrimary = info.primaryColor;
			}
		});
		return () => unsub?.();
	});

	onMount(async () => {
		await loadData();
		await tick();
		await initMap();
		setTimeout(() => { showOverlay = true; }, 2000);
		setTimeout(() => { animateCountUp(); }, 2800);
	});

	$effect(() => {
		const id = setInterval(() => { now = Date.now(); }, 1000);
		return () => clearInterval(id);
	});
</script>


<div>
	{#key i18nTick}
	{#if loading}
		<div class="flex items-center justify-center py-12 mt-20">
			<svg
				class="animate-spin h-8 w-8 text-gray-400"
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
			>
				<circle
					class="opacity-25"
					cx="12"
					cy="12"
					r="10"
					stroke="currentColor"
					stroke-width="4"
				></circle>
				<path
					class="opacity-75"
					fill="currentColor"
					d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
				></path>
			</svg>
			<span class="ml-3 text-gray-500">{t('loading_dashboard')}</span>
		</div>
	{:else}
		<!-- Hero: the realm's cover, pane-bleed, with content inside; a plain header when the realm has no cover -->
		{#if realmData}
			{#if heroCover}
			<div
				class="hero-screen"
				style="background-image: url('{heroCover}');"
			>
				<div
					class="hero-gradient"
					style="opacity: {showOverlay ? 1 : 0};"
				></div>

				<div
					class="hero-bottom-zone"
					style="opacity: {showOverlay ? 1 : 0}; transform: translateY({showOverlay ? '0px' : '24px'});"
				>
					<div class="hero-identity">
						<div class="hero-brand-row">
							<img
								src={brandingLogo}
								alt={realmData.name || t('realm_default')}
								class="hero-logo"
								onerror={(e) => { e.currentTarget.src = '/images/logo_sphere_only.svg'; }}
							/>
							<h1 class="hero-title">{realmData.name || t('realm_default')}</h1>
						</div>
						{#if realmData.welcome_message}
							<p class="hero-welcome">{realmData.welcome_message}</p>
						{/if}
					</div>

					<div class="hero-chevron">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<path d="M6 9l6 6 6-6" />
						</svg>
					</div>
				</div>
			</div>
			{:else if coverChecked}
			<div class="hero-plain" style="--realm-primary: {brandingPrimary}">
				<div class="hero-identity">
					<div class="hero-brand-row">
						<img
							src={brandingLogo}
							alt=""
							class="hero-logo"
							onerror={(e) => { e.currentTarget.src = '/images/logo_sphere_only.svg'; }}
						/>
						<h1 class="hero-title">{realmData.name || t('realm_default')}</h1>
					</div>
					{#if realmData.welcome_message}
						<p class="hero-welcome">{realmData.welcome_message}</p>
					{/if}
				</div>
			</div>
			{/if}

		<style>
			@keyframes bounceDown {
				0%, 100% { transform: translateY(0); }
				50% { transform: translateY(8px); }
			}
			.hero-screen {
				width: 100%;
				height: 100vh;
				min-height: 520px;
				background: center / cover no-repeat;
				position: relative;
				margin-top: -6rem;
				padding-top: 6rem;
				overflow: hidden;
			}
			/* No cover: a short header on a soft tint of the realm's colour, so the page's content starts on the first screen. */
			.hero-plain {
				margin-top: -6rem;
				padding: 88px 24px 36px;
				display: flex;
				justify-content: center;
				background: #f6f7f9;
				background: linear-gradient(180deg, color-mix(in srgb, var(--realm-primary) 12%, #fff) 0%, #fff 100%);
			}
			.hero-gradient {
				position: absolute;
				left: 0;
				right: 0;
				bottom: 0;
				/* Fade begins ~33% from bottom; solid white fills the branding band below */
				height: 40%;
				background: linear-gradient(
					to top,
					#ffffff 0%,
					#ffffff 90%,
					rgba(255, 255, 255, 0.7) 96%,
					transparent 100%
				);
				pointer-events: none;
				transition: opacity 3s cubic-bezier(0.25, 0.1, 0.25, 1);
			}
			.hero-bottom-zone {
				position: absolute;
				left: 0;
				right: 0;
				bottom: 0;
				height: 32%;
				min-height: 200px;
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				padding: 0 24px 28px;
				z-index: 2;
				transition: opacity 2.5s cubic-bezier(0.25, 0.1, 0.25, 1) 0.5s,
					transform 3s cubic-bezier(0.16, 1, 0.3, 1) 0.5s;
			}
			.hero-identity {
				width: 100%;
				max-width: 720px;
				text-align: center;
			}
			.hero-brand-row {
				display: flex;
				align-items: center;
				justify-content: center;
				gap: 14px;
				margin-bottom: 10px;
			}
			.hero-logo {
				width: clamp(40px, 7vw, 52px);
				height: clamp(40px, 7vw, 52px);
				object-fit: contain;
				flex-shrink: 0;
			}
			.hero-title {
				font-size: clamp(1.75rem, 5vw, 2.35rem);
				font-weight: 700;
				color: #111827;
				margin: 0;
				line-height: 1.15;
			}
			.hero-welcome {
				font-size: clamp(0.95rem, 2.8vw, 1.05rem);
				color: #374151;
				font-style: italic;
				margin: 0 auto;
				max-width: 540px;
				line-height: 1.55;
			}
			.hero-chevron {
				margin-top: 18px;
				color: #111827;
				opacity: 0.7;
			}
			.hero-chevron svg {
				width: 28px;
				height: 28px;
				animation: bounceDown 2s ease-in-out infinite;
			}
			.join-btn {
				display: inline-flex;
				align-items: center;
				gap: 10px;
				padding: 16px 48px;
				border-radius: 12px;
				background: var(--realm-primary, #111827);
				color: #fff;
				font-size: 1.15rem;
				font-weight: 600;
				text-decoration: none;
				box-shadow: 0 4px 14px rgba(0,0,0,0.15);
				transition: filter 0.2s, transform 0.2s;
				letter-spacing: 0.02em;
			}
			.join-btn:hover {
				filter: brightness(0.9);
				transform: translateY(-1px);
			}
			.kpi-card {
				background: #fff;
				border-radius: 12px;
				padding: 16px 18px;
				box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04);
				transition: box-shadow 0.2s ease, transform 0.2s ease;
			}
			.kpi-card:hover {
				box-shadow: 0 2px 8px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06);
				transform: translateY(-2px);
			}
			.kpi-header {
				display: flex;
				align-items: center;
				gap: 8px;
				margin-bottom: 8px;
			}
			.kpi-icon {
				display: flex;
				align-items: center;
				justify-content: center;
				flex-shrink: 0;
			}
			.kpi-label {
				font-size: 0.8rem;
				font-weight: 500;
				color: #6b7280;
				letter-spacing: 0.01em;
			}
			.kpi-value {
				font-size: 1.85rem;
				font-weight: 700;
				color: #111827;
				margin: 0;
				line-height: 1.1;
				font-variant-numeric: tabular-nums;
			}
			.realm-status-card {
				background: #fff;
				border-radius: 16px;
				padding: 28px;
				box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.05);
				border: 1px solid #e5e7eb;
			}
			.realm-status-header {
				display: flex;
				align-items: flex-start;
				justify-content: space-between;
				gap: 16px;
				margin-bottom: 24px;
				flex-wrap: wrap;
			}
			.realm-status-badge {
				display: inline-flex;
				align-items: center;
				gap: 8px;
				padding: 8px 14px;
				border-radius: 999px;
				font-size: 0.85rem;
				font-weight: 600;
				border: 1px solid;
			}
			.realm-status-dot {
				width: 8px;
				height: 8px;
				border-radius: 999px;
				flex-shrink: 0;
			}
			.realm-stage-track {
				position: relative;
				margin-bottom: 24px;
			}
			.realm-stage-line {
				position: absolute;
				top: 18px;
				left: 8%;
				right: 8%;
				height: 2px;
				background: #e5e7eb;
				z-index: 0;
			}
			.realm-stage-line-fill {
				position: absolute;
				top: 18px;
				left: 8%;
				height: 2px;
				background: #10b981;
				z-index: 0;
				transition: width 0.5s ease;
			}
			.realm-stage-steps {
				display: flex;
				justify-content: space-between;
				position: relative;
				z-index: 1;
			}
			.realm-stage-step {
				display: flex;
				flex-direction: column;
				align-items: center;
				flex: 1;
				min-width: 0;
			}
			.realm-stage-circle {
				width: 36px;
				height: 36px;
				border-radius: 999px;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 0.75rem;
				font-weight: 700;
				border: 2px solid;
			}
			.realm-status-metrics {
				display: grid;
				grid-template-columns: repeat(2, minmax(0, 1fr));
				gap: 12px;
			}
			@media (min-width: 768px) {
				.realm-status-metrics {
					grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
				}
			}
			.realm-status-metric {
				background: #f9fafb;
				border: 1px solid #f3f4f6;
				border-radius: 12px;
				padding: 14px 16px;
			}
			.realm-status-metric-label {
				font-size: 0.75rem;
				color: #6b7280;
				margin-bottom: 4px;
			}
			.realm-status-metric-value {
				font-size: 1.05rem;
				font-weight: 700;
				color: #111827;
			}
			.realm-progress-bar {
				height: 8px;
				border-radius: 999px;
				background: #e5e7eb;
				overflow: hidden;
				margin-top: 8px;
			}
			.realm-progress-fill {
				height: 100%;
				border-radius: 999px;
				transition: width 0.8s ease;
			}
			.realm-checklist {
				display: grid;
				grid-template-columns: repeat(2, minmax(0, 1fr));
				gap: 10px;
				margin-top: 16px;
			}
			@media (min-width: 768px) {
				.realm-checklist {
					grid-template-columns: repeat(4, minmax(0, 1fr));
				}
			}
			.realm-check-item {
				display: flex;
				align-items: center;
				gap: 8px;
				padding: 10px 12px;
				border-radius: 10px;
				border: 1px solid #f3f4f6;
				background: #fafafa;
				font-size: 0.82rem;
				color: #374151;
			}
		</style>

			<!-- Manifesto -->
			{#if realmData.manifesto}
				<div style="max-width: 700px; margin: 0 auto; padding: 2.5rem 24px 0;">
					<p style="font-size: 1.1rem; color: #374151; line-height: 1.8; text-align: center;">
						{realmData.manifesto}
					</p>
				</div>
			{/if}

			<!-- Join button; a member is taken to their dashboard instead -->
			<div style="display: flex; justify-content: center; padding: 2.5rem 0;">
				<a
					href={isMember ? '/extensions/member_dashboard' : '/join'}
					class="join-btn"
					style="--realm-primary: {brandingPrimary}"
				>
					{t(isMember ? 'my_dashboard' : 'join_this_realm')}
					<svg style="width: 20px; height: 20px;" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
					</svg>
				</a>
			</div>

			<!-- Codex-driven dashboard blocks -->
			{#if dashboardSections.length > 0}
				{@const registered = members}
				<div class="px-4 pb-6 lg:px-6">
					<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
						{#if dashboardSections.includes('migration_progress')}
							{@const target = Number(lifecycleData.population_target || lifecycleData.critical_mass || 0)}
							{@const pct = target > 0 ? Math.min(100, Math.round((registered / target) * 100)) : 0}
							<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
								<div class="text-sm font-medium text-gray-500 mb-2">{dashboardConfig.public?.migration_progress?.label || 'Population migrated'}</div>
								<div class="text-3xl font-bold text-gray-900">{pct}%</div>
								<div class="realm-progress-bar">
									<div class="realm-progress-fill" style="width: {pct}%; background: #10b981;"></div>
								</div>
								<div class="text-sm text-gray-500 mt-2">{registered.toLocaleString()} of {target.toLocaleString()} migrated</div>
							</div>
						{/if}

						{#if dashboardSections.includes('departments') && departments.length > 0}
							<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
								<div class="text-sm font-medium text-gray-500 mb-2">Departments</div>
								<div class="text-3xl font-bold text-gray-900 mb-3">{departments.length}</div>
								<div class="flex flex-wrap gap-2">
									{#each departments as dept (dept)}
										<span class="inline-block px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs">{dept}</span>
									{/each}
								</div>
							</div>
						{/if}

						{#if dashboardSections.includes('countdown')}
							<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
								<div class="text-sm font-medium text-gray-500 mb-2">{dashboardConfig.public?.countdown?.label || 'Time to go-live'}</div>
								{#if goLiveRemaining}
									<div class="text-3xl font-bold text-gray-900" style="font-variant-numeric: tabular-nums;">
										{goLiveRemaining.days}d {goLiveRemaining.hours}h {goLiveRemaining.minutes}m {goLiveRemaining.seconds}s
									</div>
								{:else}
									<div class="text-3xl font-bold text-green-600">{t('countdown_live')}</div>
								{/if}
							</div>
						{/if}

						{#if dashboardSections.includes('citizen_counter')}
							<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
								<div class="text-sm font-medium text-gray-500 mb-2">{dashboardConfig.public?.citizen_counter?.label || 'Citizens onboarded'}{statusData?.users_simulated ? ' (simulated)' : ''}</div>
								<div class="text-3xl font-bold text-gray-900">{Number(statusData?.users_count ?? lifecycleData.registered_users ?? 0).toLocaleString()}</div>
							</div>
						{/if}

						{#if dashboardSections.includes('threshold')}
							{@const mass = Number(lifecycleData.critical_mass || 0)}
							{@const pct = mass > 0 ? Math.min(100, Math.round((registered / mass) * 100)) : 0}
							<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
								<div class="text-sm font-medium text-gray-500 mb-2">{dashboardConfig.public?.threshold?.label || 'Critical mass'}</div>
								<div class="text-3xl font-bold text-gray-900">{pct}%</div>
								<div class="realm-progress-bar">
									<div class="realm-progress-fill" style="width: {pct}%; background: #2563eb;"></div>
								</div>
								<div class="text-sm text-gray-500 mt-2">{registered.toLocaleString()} / {mass.toLocaleString()}</div>
							</div>
						{/if}
					</div>
				</div>
			{/if}

			<!-- Realm lifecycle status -->
			{#if statusData}
				<div class="px-4 pb-8 lg:px-6">
					<div class="realm-status-card">
						<div class="realm-status-header">
							<div style="flex: 1; min-width: 240px;">
								<p style="font-size: 0.75rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280; margin: 0 0 8px;">{t('realm_status')}</p>
								<h2 style="font-size: 1.5rem; font-weight: 700; color: #111827; margin: 0 0 8px;">{t('stage_phase', { label: stageLabel })}</h2>
								<p style="font-size: 0.95rem; color: #4b5563; line-height: 1.6; margin: 0; max-width: 640px;">{stageDescription}</p>
							</div>
							<span
								class="realm-status-badge"
								style="background: {stageTheme.bg}; border-color: {stageTheme.border}; color: {stageTheme.text};"
							>
								<span class="realm-status-dot" style="background: {stageTheme.dot};"></span>
								{t('currently', { label: stageLabel })}
							</span>
						</div>

						<div class="realm-stage-track">
							<div class="realm-stage-line"></div>
							<div
								class="realm-stage-line-fill"
								style="width: {lifecycleStageIndex / (STAGES.length - 1) * 84}%;"
							></div>
							<div class="realm-stage-steps">
								{#each STAGES as stage, i}
									{@const isCurrent = i === lifecycleStageIndex}
									{@const isPast = i < lifecycleStageIndex}
									<div class="realm-stage-step">
										<div
											class="realm-stage-circle"
											style="
												background: {isCurrent ? stageTheme.accent : isPast ? '#10b981' : '#f3f4f6'};
												border-color: {isCurrent ? stageTheme.accent : isPast ? '#10b981' : '#d1d5db'};
												color: {isCurrent || isPast ? '#fff' : '#9ca3af'};
											"
										>
											{#if isPast}
												<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
											{:else}
												{i + 1}
											{/if}
										</div>
										<span
											style="font-size: 0.72rem; font-weight: {isCurrent ? '700' : '500'}; margin-top: 8px; text-align: center; color: {isCurrent ? stageTheme.text : isPast ? '#059669' : '#9ca3af'};"
										>
											{localizedStageLabel(stage)}
										</span>
									</div>
								{/each}
							</div>
						</div>

						<div class="realm-status-metrics">
							<div class="realm-status-metric">
								<div class="realm-status-metric-label">Registration</div>
								<div class="realm-status-metric-value" style="color: {registrationLabel(registrationOpen).color};">
									{registrationLabel(registrationOpen).text}
								</div>
							</div>
							<div class="realm-status-metric">
								<div class="realm-status-metric-label">{membersLabel(statusData)}</div>
								<div class="realm-status-metric-value">
									{members.toLocaleString()}
								</div>
							</div>
							{#if statusData.proposals_count != null}
							<div class="realm-status-metric">
								<div class="realm-status-metric-label">Governance Activity</div>
								<div class="realm-status-metric-value">
									{Number(statusData.proposals_count ?? 0).toLocaleString()} proposals · {Number(statusData.votes_count ?? 0).toLocaleString()} votes
								</div>
							</div>
							{/if}
							<div class="realm-status-metric">
								<div class="realm-status-metric-label">{quarterCount === 1 && statusData.quarters?.[0]?.is_capital ? 'Capital Quarter' : 'Quarters'}</div>
								<div class="realm-status-metric-value">
									{quarterCount > 0 ? quarterCount : 'Single realm'}
								</div>
							</div>
						</div>

						{#if (realmStage === 'alpha' || realmStage === 'beta') && Number(lifecycleData.critical_mass) > 0}
							<div style="margin-top: 20px; padding: 16px; border-radius: 12px; background: {stageTheme.bg}; border: 1px solid {stageTheme.border};">
								<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap;">
									<div>
										<div style="font-size: 0.8rem; font-weight: 600; color: {stageTheme.text};">Path to next phase</div>
										<div style="font-size: 0.85rem; color: #4b5563; margin-top: 4px;">
											{members.toLocaleString()} of {Number(lifecycleData.critical_mass).toLocaleString()} members needed for the next phase
										</div>
									</div>
									{#if stageProgressPct >= 1}
										<div style="font-size: 1.25rem; font-weight: 700; color: {stageTheme.accent};">{stageProgressPct}%</div>
									{/if}
								</div>
								{#if stageProgressPct >= 1}
									<div class="realm-progress-bar">
										<div class="realm-progress-fill" style="width: {stageProgressPct}%; background: {stageTheme.accent};"></div>
									</div>
								{/if}
							</div>
						{/if}

						{#if realmStage === 'beta' || realmStage === 'production'}
							<div class="realm-checklist">
								<div class="realm-check-item">
									<span style="color: {lifecycleData.deposits_locked ? '#059669' : '#9ca3af'};">{lifecycleData.deposits_locked ? '✓' : '○'}</span>
									Deposits {lifecycleData.deposits_locked ? 'locked' : 'refundable'}
								</div>
								<div class="realm-check-item">
									<span style="color: {lifecycleData.land_acquired ? '#059669' : '#9ca3af'};">{lifecycleData.land_acquired ? '✓' : '○'}</span>
									Land {lifecycleData.land_acquired ? 'secured' : 'pending'}
								</div>
								<div class="realm-check-item">
									<span style="color: {lifecycleData.infrastructure_ready ? '#059669' : '#9ca3af'};">{lifecycleData.infrastructure_ready ? '✓' : '○'}</span>
									Infrastructure {lifecycleData.infrastructure_ready ? 'ready' : 'in progress'}
								</div>
								<div class="realm-check-item">
									<span style="color: {lifecycleData.providers_ready ? '#059669' : '#9ca3af'};">{lifecycleData.providers_ready ? '✓' : '○'}</span>
									Providers {lifecycleData.providers_ready ? 'ready' : 'pending'}
								</div>
							</div>
						{/if}
					</div>
				</div>
			{/if}

			<!-- KPI stats -->
			{#if kpiCards.length > 0}
				<div class="px-4 pb-6 lg:px-6">
					<div class="grid grid-cols-2 md:grid-cols-4 gap-4">
						{#each kpiCards as card, i}
							<div
								class="kpi-card"
								style="border-left: 3px solid {card.color}; opacity: {kpiVisible ? 1 : 0}; transform: translateY({kpiVisible ? '0px' : '16px'}); transition: opacity 0.5s ease {i * 0.08}s, transform 0.5s ease {i * 0.08}s;"
							>
								<div class="kpi-header">
									<div class="kpi-icon" style="color: {card.color};">
										{#if card.icon === 'users'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
										{:else if card.icon === 'org'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a4 4 0 0 0-8 0v2"/><path d="M12 12v3"/><circle cx="12" cy="12" r="1"/></svg>
										{:else if card.icon === 'proposal'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
										{:else if card.icon === 'vote'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
										{:else if card.icon === 'transfer'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
										{:else if card.icon === 'zone'}
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
										{/if}
									</div>
									<span class="kpi-label">{card.label}</span>
								</div>
								<p class="kpi-value">
									{(animatedValues[i] ?? 0).toLocaleString()}
								</p>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<!-- The realm's departments, for anyone (unless the codex's own block lists them above) -->
			{#if departmentRows.length > 0 && !(dashboardSections.includes('departments') && departments.length > 0)}
				<div class="px-4 pb-6 lg:px-6">
					<div class="bg-white rounded-lg border border-gray-200 shadow p-6">
						<h3 class="text-xl font-semibold text-gray-900 mb-1">Departments</h3>
						<p class="text-sm text-gray-500 mb-4">Who runs what in this realm.</p>
						<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
							{#each departmentRows as dep (dep.name)}
								<div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
									<div class="font-medium text-gray-900">{dep.name}</div>
									{#if dep.description}
										<div class="text-sm text-gray-500 mt-1">{dep.description}</div>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				</div>
			{/if}
		{/if}

		<div class="space-y-4 px-4 pb-8 lg:px-6">
			<!-- Quarters (read-only) -->
			{#if showQuartersCard}
				<div class="rounded-lg border border-gray-200 shadow-md bg-white p-6">
					<h3 class="text-lg font-semibold text-gray-900 mb-1">Quarters</h3>
					<p class="text-sm text-gray-500 mb-4">
						This realm scales horizontally: members are spread across autonomous quarters.
					</p>

					{#if myQuarterLabel}
						<div class="mb-4 inline-flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>
							<span class="text-sm text-blue-900">Your quarter: <strong>{myQuarterLabel}</strong></span>
						</div>
					{/if}

					{#if scaleStatus}
						<p class="text-sm text-gray-600 mb-4">
							{#if scaleStatus.auto_scale_enabled}
								This realm grows in quarters of up to <strong>{Number(scaleStatus.n).toLocaleString()}</strong> members:
								a new one opens when the newest is nearly full.
							{:else}
								Automatic expansion is currently paused for this realm.
							{/if}
						</p>
					{/if}

					{#if quarterCount > 1}
						<div class="overflow-x-auto rounded-lg border border-gray-200">
							<table class="min-w-full text-sm">
								<thead class="bg-gray-50 text-gray-500">
									<tr>
										<th class="text-left font-medium px-3 py-2">#</th>
										<th class="text-left font-medium px-3 py-2">Name</th>
										<th class="text-right font-medium px-3 py-2">Members</th>
										<th class="text-left font-medium px-3 py-2">Status</th>
									</tr>
								</thead>
								<tbody class="divide-y divide-gray-100">
									{#each quartersList as q (q.canister_id)}
										<tr class={q.canister_id === myQuarterId ? 'bg-blue-50/50' : ''}>
											<td class="px-3 py-2 text-gray-700">{q.index ?? 0}</td>
											<td class="px-3 py-2 font-medium text-gray-900">
												{q.name}{#if q.is_capital}<span class="ml-1 text-[10px] uppercase tracking-wide text-blue-600">capital</span>{/if}
											</td>
											<td class="px-3 py-2 text-right text-gray-700">{Number(q.population ?? 0).toLocaleString()}</td>
											<td class="px-3 py-2 text-gray-600">{q.status}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				</div>
			{/if}

			<!-- Zones Map -->
			{#if zones.length > 0}
				<div class="rounded-lg border border-gray-200 shadow-md bg-white p-6">
					<h3 class="text-xl font-semibold text-gray-900 mb-1">Realm Zones</h3>
					<p class="text-sm text-gray-500 mb-4">
						{zones.length} zone{zones.length !== 1 ? 's' : ''} in this realm
					</p>
					<div
						bind:this={mapContainer}
						style="width: 100%; height: 320px; position: relative; z-index: 0;"
						class="rounded-lg overflow-hidden border border-gray-200"
					></div>
				</div>
			{/if}

			<!-- Latest Users -->
			{#if latestUsers.length > 0}
				<div class="rounded-lg border border-gray-200 shadow-md bg-white p-6">
					<h3 class="text-lg font-semibold text-gray-900 mb-4">Latest Members</h3>
				<div class="grid gap-4" style="grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));">
					{#each latestUsers as user}
						<div class="flex flex-col items-center">
								<img
									src={fallbackAvatar(user.id || user.name)}
									alt={user.name || user.id}
									width="48"
									height="48"
									style="width: 48px; height: 48px; border-radius: 9999px;"
									class="ring-2 ring-gray-200 hover:ring-gray-300 transition-all duration-200"
								/>
								<span
									class="text-xs text-gray-600 text-center truncate w-full mt-1"
									title={user.name || user.id || ''}
								>
									{user.name || (user.id ? user.id.substring(0, 8) : '—')}
								</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
	{/key}
</div>
