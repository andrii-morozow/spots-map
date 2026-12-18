import { memo, type ComponentProps } from "react";
import type { SpotHover } from "@/contexts/spot-hover";
import { AdminSpotActions } from "../AdminSpotActions";
import { SpotCard } from "../SpotCard";
import type { AdminExplorerSpot, ExplorerSpot } from "../SpotsExplorer";
import { useSpotListHover } from "./use-spot-list-hover";

type Props =
  | { mode: "public"; spots: ExplorerSpot[] }
  | { mode: "admin"; spots: AdminExplorerSpot[] };

type CardProps = ComponentProps<typeof SpotCard>;
type RowProps = CardProps &
  Partial<Pick<SpotHover, "onHover" | "onFocus">> & { highlighted: boolean };

const SpotRow = memo(function SpotRow({
  highlighted,
  onHover,
  onFocus,
  ...card
}: RowProps) {
  const { id } = card.spot;
  return (
    <li
      data-highlighted={highlighted || undefined}
      className="p-4 data-highlighted:bg-violet-500/15 data-highlighted:shadow-[inset_3px_0_#a78bfa]"
      onMouseEnter={() => onHover?.(id)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => {
        onHover?.(null);
        onFocus?.(id);
      }}
      onBlur={() => onFocus?.(null)}
    >
      <SpotCard {...card} />
      {card.mode === "admin" && (
        <AdminSpotActions kind="spot" spot={card.spot} />
      )}
    </li>
  );
});

export function SpotsList(props: Props) {
  const { highlightedId, onHover, onFocus } = useSpotListHover();

  const renderRow = (card: CardProps) => (
    <SpotRow
      key={card.spot.id}
      {...card}
      highlighted={highlightedId === card.spot.id}
      onHover={onHover}
      onFocus={onFocus}
    />
  );

  return (
    <ul className="divide-y">
      {props.mode === "admin"
        ? props.spots.map((spot) => renderRow({ mode: "admin", spot }))
        : props.spots.map((spot) => renderRow({ mode: "public", spot }))}
    </ul>
  );
}
