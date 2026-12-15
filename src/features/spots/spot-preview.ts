export function isSpotPreview() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SPOTS !== "false"
  );
}
