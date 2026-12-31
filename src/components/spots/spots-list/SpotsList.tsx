import { memo, type ComponentProps, type Ref } from "react";
import type { SpotInteractions } from "@/features/explorer/spot-interactions";
import type {
  AdminSpotSummary,
  PublicSpotSummary,
} from "@/features/spots/spot.types";
import { cn } from "@/lib/utils";
import { AdminSpotActions } from "../AdminSpotActions";
import { SpotCard } from "../SpotCard";
import { useSpotListHover } from "./use-spot-list-hover";
import { useSpotListSelection } from "./use-spot-list-selection";

type Props =
  | { mode: "public"; spots: PublicSpotSummary[] }
  | { mode: "admin"; spots: AdminSpotSummary[] };

type CardProps = ComponentProps<typeof SpotCard>;
type RowProps = CardProps &
  Partial<Pick<SpotInteractions, "onHover" | "onFocus">> & {
    highlighted: boolean;
    selected: boolean;
    selectedRow: Ref<HTMLLIElement>;
  };

const SpotRow = memo(function SpotRow({
  highlighted,
  selected,
  selectedRow,
  onHover,
  onFocus,
  ...card
}: RowProps) {
  const { id } = card.spot;
  return (
    <li
      ref={selected ? selectedRow : null}
      aria-current={selected || undefined}
      data-highlighted={highlighted || undefined}
      className={cn(
        "scroll-mt-10 p-4",
        selected
          ? "bg-violet-500/25 inset-ring-2 inset-ring-violet-400"
          : "data-highlighted:bg-violet-500/15 data-highlighted:shadow-[inset_3px_0_#a78bfa]",
      )}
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

export const SpotsList = memo(function SpotsList(props: Props) {
  const { highlightedId, onHover, onFocus } = useSpotListHover();
  const { selectedId, selectedRow, selectCard } = useSpotListSelection();

  const renderRow = (card: CardProps) => (
    <SpotRow
      key={card.spot.id}
      {...card}
      highlighted={highlightedId === card.spot.id}
      selected={selectedId === card.spot.id}
      selectedRow={selectedRow}
      onSelectSpot={card.mode === "admin" ? selectCard : undefined}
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
});
