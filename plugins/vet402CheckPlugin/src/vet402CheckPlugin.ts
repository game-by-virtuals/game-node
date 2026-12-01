import {
  GameWorker,
  GameFunction,
  ExecutableGameFunctionResponse,
  ExecutableGameFunctionStatus,
} from "@virtuals-protocol/game";

import {
  fetchVet402Check,
  formatSummaryForAgent,
  normalizeVet402Check,
} from "./checkLogic";

interface IVet402CheckPluginOptions {
  id?: string;
  name?: string;
  description?: string;
}

class Vet402CheckPlugin {
  private id: string;
  private name: string;
  private description: string;

  constructor(options: IVet402CheckPluginOptions = {}) {
    this.id = options.id || "vet402_check_worker";
    this.name = options.name || "vet402 x402 Check Worker";
    this.description =
      options.description ||
      "Worker that queries vet402's free public check API before paying an x402 URL. Returns ALLOW, WARN, or BLOCK from independent delivery records. Fails open except on BLOCK.";
  }

  public getWorker(data?: {
    functions?: GameFunction<any>[];
    getEnvironment?: () => Promise<Record<string, any>>;
  }): GameWorker {
    return new GameWorker({
      id: this.id,
      name: this.name,
      description: this.description,
      functions: data?.functions || [this.checkX402UrlFunction],
    });
  }

  get checkX402UrlFunction() {
    return new GameFunction({
      name: "check_x402_url",
      description:
        "Call vet402's free check API for a target x402 HTTP URL before payment. Returns ALLOW/WARN/BLOCK. Only BLOCK stops payment; check errors are fail-open.",
      args: [
        {
          name: "url",
          description:
            "The x402 resource URL the agent plans to pay (same URL used for the eventual 402 request).",
        },
      ] as const,
      executable: async (args, logger) => {
        const rawUrl = typeof args.url === "string" ? args.url.trim() : "";
        if (!rawUrl) {
          return new ExecutableGameFunctionResponse(
            ExecutableGameFunctionStatus.Failed,
            "url is required"
          );
        }

        logger(`vet402 check: ${rawUrl}`);

        const fetchResult = await fetchVet402Check(rawUrl);
        const summary = normalizeVet402Check(
          rawUrl,
          fetchResult.body,
          fetchResult.ok ? undefined : fetchResult.error
        );
        const message = formatSummaryForAgent(summary);
        logger(message);

        if (summary.should_stop_payment) {
          return new ExecutableGameFunctionResponse(
            ExecutableGameFunctionStatus.Failed,
            `${message}\n\nvet402 BLOCK — do not pay this endpoint.`
          );
        }

        return new ExecutableGameFunctionResponse(
          ExecutableGameFunctionStatus.Done,
          message
        );
      },
    });
  }
}

export default Vet402CheckPlugin;