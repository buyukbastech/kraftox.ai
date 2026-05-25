export const LANGUAGE_AGENTS: Record<string, string> = {
    "Türkçe": "agent_edd2377c1b56c086f13addabbb",
    "English": "agent_b9f8b69dc61b2627fd480ccd65",
    "Deutsch": "agent_ef62cb46329f4414683ccbfe3f",
    "Español": "agent_6e85c56915b919e24ade784cdd",
    "Français": "agent_49d82c34e949c4a3a56e614aec",
    "Italiano": "agent_657316281868eace121416dac9",
    "Русский": "agent_4cb9c90f913a08dc548e067c86",
    "العربية": "agent_eed4fe028202d701beb86bdf00",
};

export type Language = keyof typeof LANGUAGE_AGENTS;

export const DEFAULT_LANGUAGE: Language = "Türkçe";
