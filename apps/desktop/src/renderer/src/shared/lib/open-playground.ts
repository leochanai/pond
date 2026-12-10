import { getAppHistory } from "@/shared/lib/app-router";

export const PLAYGROUND_PATH = "/playground";

export function openPlayground(): void {
  getAppHistory()?.push(PLAYGROUND_PATH);
}
