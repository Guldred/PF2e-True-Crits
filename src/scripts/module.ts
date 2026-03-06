import { registerInitHook } from "../module/hooks/init.js";
import { registerReadyHook } from "../module/hooks/ready.js";
import { registerSetupHook } from "../module/hooks/setup.js";

registerInitHook();
registerSetupHook();
registerReadyHook();
