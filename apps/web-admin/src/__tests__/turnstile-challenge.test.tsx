import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { TurnstileChallenge } from "../components/TurnstileChallenge";

describe("Turnstile challenge", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("uses only the public site key and passes verified tokens to login", () => {
    let receiveToken: ((token: string) => void) | undefined;
    const renderWidget = vi.fn(
      (
        _container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
        },
      ) => {
        receiveToken = options.callback;
        return "widget-1";
      },
    );
    const removeWidget = vi.fn();
    const onToken = vi.fn();
    vi.stubGlobal("turnstile", { render: renderWidget, remove: removeWidget });

    const { unmount } = render(
      <TurnstileChallenge siteKey="public-site-key" onToken={onToken} />,
    );

    expect(renderWidget).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: "public-site-key" }),
    );
    receiveToken?.("verified-token");
    expect(onToken).toHaveBeenCalledWith("verified-token");

    unmount();
    expect(removeWidget).toHaveBeenCalledWith("widget-1");
  });
});
