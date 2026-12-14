// The most recent match results, kept in memory only so the plan page can say why a program may match.
// Never stored, never sent; gone on reload.
let last = null;
export const setLastMatch = (v) => { last = v; };
export const getLastMatch = () => last;
