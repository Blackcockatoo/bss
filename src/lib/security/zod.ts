import { z } from "zod";

// Configure before constructing any schema. Otherwise Zod probes Function(),
// which the browser reports as a violation even when Zod catches the error.
z.config({ jitless: true });

export { z };
