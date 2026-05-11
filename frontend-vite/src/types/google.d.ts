interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      type?: "standard" | "icon";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: string | number;
      logo_alignment?: "left" | "center";
    },
  ): void;
  prompt(): void;
  disableAutoSelect(): void;
}

interface Window {
  dataLayer: unknown[] | undefined;
  gtag?: (...args: unknown[]) => void;
  google?: {
    accounts: {
      id: GoogleAccountsId;
    };
  };
}
