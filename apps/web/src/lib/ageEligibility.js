const ISO_DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function getAgeFromDateOfBirth(value, today = new Date()) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) return null;

  let age = today.getFullYear() - year;
  const birthdayNotReached =
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day);
  if (birthdayNotReached) age -= 1;
  return age;
}

export function isAdultDateOfBirth(value, today = new Date()) {
  const age = getAgeFromDateOfBirth(value, today);
  return age !== null && age >= 18;
}

export function latestEligibleDateOfBirth(today = new Date()) {
  const year = today.getFullYear() - 18;
  const month = today.getMonth();
  const day = Math.min(today.getDate(), new Date(year, month + 1, 0).getDate());
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
