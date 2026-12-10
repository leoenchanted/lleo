const defaultEquipment = [
  { name: 'SONY A7M4', label: 'DIGITAL' },
  { name: 'FE 35mm f/1.4 GM', label: 'LENS' },
  { name: 'CONTAX G2', label: '35MM FILM' },
  { name: 'RICOH GR IIIx', label: 'DAILY' },
];

export function getEquipment(stored) {
  const items = Array.isArray(stored) ? stored : defaultEquipment;
  return items
    .filter((item) => typeof item?.name === 'string' && item.name.trim())
    .map(({ name, label }) => ({ name: name.trim(), label: typeof label === 'string' ? label.trim() : '' }));
}
