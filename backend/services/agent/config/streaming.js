// Only some LLM calls produce the text the user is meant to read. The router's
// classification, the coding agent's intent check, the vision agent's prompt
// rewrite and the pdf/ppt JSON generators are all internal - streaming those
// verbatim would show the user the word "chat", or a wall of raw JSON.
//
// Calls whose output IS the answer carry this tag, and the controller streams
// only those. LangChain propagates callbacks through nested calls
// automatically, so nothing else needs to thread config around.
export const FINAL_ANSWER_TAG = "final-answer"

// Spread into an llm.invoke() call: llm.invoke(messages, STREAM_TO_USER)
export const STREAM_TO_USER = { tags: [FINAL_ANSWER_TAG] }
