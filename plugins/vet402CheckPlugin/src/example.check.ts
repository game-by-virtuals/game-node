import {
  fetchVet402Check,
  formatSummaryForAgent,
  normalizeVet402Check,
} from "./checkLogic";

const target =
  process.argv[2]?.trim() || "https://example.com/paid-resource";

void (async () => {
  const result = await fetchVet402Check(target);
  const summary = normalizeVet402Check(
    target,
    result.body,
    result.ok ? undefined : result.error
  );
  console.log(formatSummaryForAgent(summary));
})();