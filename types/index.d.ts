// The ck-oneshot mod keeps no $.state: its hooks read the filesystem when they run.

declare module "claude-code" {
  interface PluginState {
    "ck-oneshot": Record<string, never>;
  }
}

