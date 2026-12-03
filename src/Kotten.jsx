// Kotten – Skolappars officiella figur (public/kotten/jublar.svg, hämtad från
// https://www.skolappar.org/kotten/jublar.svg). Appen är för åk 4–6: Kotten syns bara som en
// liten jublande Kotten på skärmen när pusslet är klart, aldrig som en egen ritning.
export default function Kotten({ size = 72, className = '' }) {
  return (
    <img src={`${import.meta.env.BASE_URL}kotten/jublar.svg`} width={size} height={size}
      className={`kotten-svg ${className}`} alt="" />
  );
}
