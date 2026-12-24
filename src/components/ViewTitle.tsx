import { SW_COLORS, SW_TYPE } from '../design/tokens';

interface ViewTitleProps {
  title: string;
  /** Page size, for a surface you read. The default suits a toolbar row over a
   *  canvas, where the title shares the line with the controls. */
  large?: boolean;
}

/** The name of the surface: one heading, no kicker above it. */
export function ViewTitle({ title, large = false }: ViewTitleProps) {
  return (
    <h1
      style={{
        flexShrink: 0,
        whiteSpace: 'nowrap',
        margin: 0,
        ...(large ? SW_TYPE.displaySm : SW_TYPE.title),
        color: SW_COLORS.ink,
      }}
    >
      {title}
    </h1>
  );
}
