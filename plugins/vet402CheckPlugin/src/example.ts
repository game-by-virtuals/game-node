import { GameAgent } from "@virtuals-protocol/game";
import Vet402CheckPlugin from "./vet402CheckPlugin";

/**
 * Minimal agent wiring (requires GAME_API_KEY in the environment).
 * For a keyless smoke test of the check API only, run `npm run example:check`.
 */
const plugin = new Vet402CheckPlugin();
const worker = plugin.getWorker({});

const agent = new GameAgent(process.env.GAME_API_KEY ?? "", {
  name: "x402 pre-payment check agent",
  goal: "Check an x402 URL with vet402 before any payment.",
  description:
    "Uses vet402's public check endpoint to surface ALLOW/WARN/BLOCK before spending on an x402 URL.",
  workers: [worker],
});

agent.setLogger((_agent, message) => {
  console.log(message);
});

void (async () => {
  if (!process.env.GAME_API_KEY) {
    console.error("Set GAME_API_KEY to run this example.");
    process.exit(1);
  }
  await agent.init();
  await agent.step({ verbose: true });
})();