import * as v from "valibot";
const pageSchema = v.optional(v.pipe(v.string(), v.transform((value) => parseInt(value, 10)), v.number(), v.minValue(1), v.maxValue(200)), "1");
const samehadakuSchema = {
    query: {
        animeList: v.object({
            page: pageSchema,
            status: v.optional(v.picklist(["ongoing", "completed"]), undefined),
        }),
        searchedAnimes: v.object({
            q: v.pipe(v.string(), v.minLength(1), v.maxLength(100)),
        }),
    },
};
export default samehadakuSchema;
