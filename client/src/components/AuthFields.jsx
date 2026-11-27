export const inputProps = {
  autoComplete: "off",
};

export function Message({ message, type = "error" }) {
  if (!message) return null;
  return <p className={`notice ${type}`} role="status">{message}</p>;
}
