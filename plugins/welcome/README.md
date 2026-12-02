# Welcome

A CrabHunt plugin that thanks people with a comment when they report an issue, and again when it's resolved. It's a small, complete example of an uploaded plugin, built on [LavaCrab PluginKit](https://github.com/zv-lab/lavacrab-pluginkit) with its Rust SDK.

## What it does

| | |
| --- | --- |
| Listens for | `issue.created`, `issue.moved` |
| May use | `issues.comment` to post as itself, `storage` to remember whom it has welcomed |
| Settings | the welcome message, whether to welcome only first-time reporters, whether to thank people when their issue is resolved, and that message |

Messages may use `:name`, `:issue`, `:title` and `:project`.

## Build and upload

```sh
rustup target add wasm32-wasip2
cargo build --release --target wasm32-wasip2
```

Upload `target/wasm32-wasip2/release/crabhunt_plugin_welcome.wasm` in **Manage → Plugins**, review what it may do, and install it. Uploading a newer build replaces the old one and keeps its settings.

## How it fits together

`src/lib.rs` is the whole plugin:

- `manifest()` names the plugin, its settings, the events it listens for and the capabilities it asks for. CrabHunt shows these to the administrator before installing it, and the sandbox refuses anything else.
- `on_event()` receives each event's JSON. Welcome reads only the fields it needs, decides what to say, and calls `issues.comment`.
- `storage` keeps a small key-value store of the plugin's own, emptied when it's uninstalled.

The events and actions CrabHunt offers are described in `src/plugins/wasm.rs`.
