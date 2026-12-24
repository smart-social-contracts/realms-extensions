/** How an assistant's answer looks on this page: the class of each kind of piece ChatMarkdown draws. */
export const ANSWER_CLASSES = {
	pre: 'bg-gray-100 dark:bg-gray-900 rounded-md p-3 my-2 overflow-x-auto text-xs font-mono',
	code: 'bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-xs font-mono',
	link: 'text-indigo-600 dark:text-indigo-400 underline hover:text-indigo-800',
	h1: 'text-xl font-bold mt-3 mb-1',
	h2: 'text-lg font-semibold mt-3 mb-1',
	h3: 'text-base font-semibold mt-3 mb-1',
	li: 'ml-4 list-disc',
	'li-num': 'ml-4 list-decimal',
};
