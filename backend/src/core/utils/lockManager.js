const locks = new Set();

export const acquire = (name) => {
  if (locks.has(name)) return false;

  locks.add(name);
  return true;
};

export const release = (name) => {
  locks.delete(name);
};
