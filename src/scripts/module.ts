import { registerInitHook } from "../module/hooks/init";
import { registerReadyHook } from "../module/hooks/ready";
import { registerSetupHook } from "../module/hooks/setup";

registerInitHook();
registerSetupHook();
registerReadyHook();
