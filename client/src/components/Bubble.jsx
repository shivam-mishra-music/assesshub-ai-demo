export default function Bubble({ on = false, letter, size = 28, fill, className = "" }) {
  return (
    <span aria-hidden="true" data-on={on} className={`bubble ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42, "--fill": fill }}>
      {letter != null && <span className={on ? (fill === "#fff" ? "relative z-10 text-deep" : "relative z-10 text-white") : ""}>{letter}</span>}
    </span>
  );
}
