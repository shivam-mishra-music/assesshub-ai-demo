export default function Working({ children }) {
  return (
    <p role="status" className="flex items-center gap-4 font-semibold">
      <span className="working flex gap-1.5" aria-hidden="true"><i /><i /><i /><i /></span>{children}
    </p>
  );
}
