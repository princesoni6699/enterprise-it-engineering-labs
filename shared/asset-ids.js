// The same fictional PC can appear in inventory, directory, reports and sign-in evidence.
export const assets = Object.freeze({d1:'PC592135', d2:'PC592136', d3:'PC592137'});

export function assetName(input) {
 const value = String(input).trim().toUpperCase();
 if (!/^(?:PC)?592\d{3}$/.test(value)) throw Error('Use a fictional asset ID such as PC592138 or 592138.');
 return 'PC' + value.slice(-6);
}

export function nextAsset(items) {
 const used = new Set([...Object.values(assets), ...items.map(item => item.name.trim().toUpperCase())]);
 // Start after the examples and wrap only if the upper end is full.
 for (let i = 0; i < 1000; i++) {
  const id = 'PC592' + String((138 + i) % 1000).padStart(3,'0');
  if (!used.has(id)) return id;
 }
 return '';
}
