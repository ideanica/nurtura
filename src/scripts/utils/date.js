const pad = (value) => String(value).padStart(2, "0");

export const todayDateOnly = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export default { todayDateOnly };
