export type ParameterType = "continuous" | "stepped" | "toggle" | "select";

export type ParamValue = number | string;

export interface ParameterDefinition {
  id: string;
  name: string;
  type: ParameterType;
  min?: number;
  max?: number;
  default: number | string;
  unit?: string;
  /** For "select" type: ordered list of option labels */
  steps?: string[];
  /** Not saved or shared: a gesture of the moment, such as holding a freeze. */
  momentary?: boolean;
}
