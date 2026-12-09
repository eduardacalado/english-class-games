export const json = (body, status = 200) => ({ status, body });
export const noContent = () => ({ status: 204 });
