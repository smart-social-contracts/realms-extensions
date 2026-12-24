/** A zone's popup on the map, built as elements: its name and description, which members write, stay text. */
export function zonePopup(doc: Document, name: string, description: string): HTMLElement {
	const box = doc.createElement('div');
	const title = box.appendChild(doc.createElement('strong'));
	title.textContent = name;
	if (description) {
		box.appendChild(doc.createElement('br'));
		box.appendChild(doc.createTextNode(description));
	}
	return box;
}
