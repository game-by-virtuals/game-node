import Vet402CheckPlugin from "./vet402CheckPlugin";

export default Vet402CheckPlugin;
export {
  fetchVet402Check,
  formatSummaryForAgent,
  normalizeVet402Check,
  recommendationFromBody,
  VET402_CHECK_BASE,
} from "./checkLogic";
export type { Vet402CheckSummary, Vet402Verdict } from "./checkLogic";