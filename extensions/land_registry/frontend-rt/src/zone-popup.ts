export interface PopupZone {
	id?: unknown;
	name?: unknown;
	kind?: unknown;
}

/**
 * A zone's popup on the map, built as elements: its name, kind and id stay text, and its colour is set through the
 * style property, which takes a colour and nothing else.
 */
export function zonePopup(doc: Document, zone: PopupZone, color: string): HTMLElement {
	const box = doc.createElement('div');
	box.style.cssText = 'padding:4px;font-size:13px;line-height:1.45';
	const add = (tag: string, text = '') => {
		const element = box.appendChild(doc.createElement(tag));
		if (text) element.textContent = text;
		return element;
	};
	add('strong', String(zone.name || 'Zone'));
	add('br');
	box.appendChild(doc.createTextNode('Type: '));
	add('span', String(zone.kind ?? '')).style.color = color;
	add('br');
	box.appendChild(doc.createTextNode('Not tied to a parcel'));
	add('br');
	const id = add('span', `H3: ${String(zone.id ?? '')}`);
	id.style.fontSize = '10px';
	id.style.color = '#9ca3af';
	return box;
}
