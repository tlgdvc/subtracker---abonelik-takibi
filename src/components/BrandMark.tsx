export default function BrandMark({
  className = "h-10 w-10",
}: {
  className?: string;
}) {
  return (
    <img
      src="/icons/subly-app-icon-192.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} shrink-0 rounded-[24%] object-cover shadow-sm`}
    />
  );
}
