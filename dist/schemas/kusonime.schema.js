import * as v from "valibot";
const pageSchema = v.optional(v.pipe(v.string(), v.transform((value) => parseInt(value, 10)), v.number(), v.minValue(1), v.maxValue(50)), "1");
const kusonimeSchema = {
    query: {
        latestUpdates: v.object({
            page: pageSchema,
        }),
        searchedBatches: v.object({
            q: v.pipe(v.string(), v.minLength(1), v.maxLength(80)),
            page: pageSchema,
        }),
    },
};
export default kusonimeSchema;
