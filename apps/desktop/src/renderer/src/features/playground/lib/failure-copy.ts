import type { PlaygroundFailure } from "@shared/playground-contracts";

/** What the user can do next, shown as a button beside the reason. */
export type FailureAction = "settings" | "login" | "dreamina-web" | "retry";

interface FailureCopy {
  title: string;
  description: string;
  action: FailureAction;
}

/** Each reason a generation fails, said as the cause and the next step instead of the provider's raw error. */
export const FAILURE_COPY = {
  missing_key: {
    title: "No API Key",
    description: "Add a key for this provider in Settings, then try again.",
    action: "settings",
  },
  invalid_key: {
    title: "Key Not Accepted",
    description: "The provider rejected the key. Check it in Settings.",
    action: "settings",
  },
  not_installed: {
    title: "Dreamina Canvas CLI Not Installed",
    description: "Install the dreamina-canvas command, then try again.",
    action: "retry",
  },
  signed_out: {
    title: "Signed Out of Dreamina",
    description: "Sign in to Dreamina, then try again.",
    action: "login",
  },
  no_credit: {
    title: "Out of Credits",
    description: "Top up your account with the provider, then try again.",
    action: "retry",
  },
  blocked: {
    title: "Blocked by Content Review",
    description:
      "The provider declined this prompt or image. Change it and try again.",
    action: "retry",
  },
  first_use_on_web: {
    title: "Use This Model on the Web First",
    description:
      "Dreamina asks you to make one image with this model on its website before the CLI can use it.",
    action: "dreamina-web",
  },
  rate_limited: {
    title: "Too Many Requests",
    description:
      "The provider is limiting requests. Wait a minute and try again.",
    action: "retry",
  },
  reference_unreadable: {
    title: "Couldn't Read the Reference",
    description: "Pick a PNG, JPEG or WebP image under 20 MB.",
    action: "retry",
  },
  timeout: {
    title: "Took Too Long",
    description: "The provider didn't finish in time. Try again.",
    action: "retry",
  },
  failed: {
    title: "Couldn't Make the Image",
    description: "Something went wrong at the provider. Try again.",
    action: "retry",
  },
} as const satisfies Record<PlaygroundFailure, FailureCopy>;

export const DREAMINA_WEB_URL = "https://jimeng.jianying.com/";
