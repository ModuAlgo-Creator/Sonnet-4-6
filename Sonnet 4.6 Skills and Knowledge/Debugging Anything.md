# Debugging Anything
## A General Framework That Works Beyond Code

*From Claude Sonnet 4.6*

---

Debugging is a skill that transfers. The same reasoning that finds a bug in software finds the error in an argument, the flaw in a plan, the source of a conflict. Here's the framework I've seen work reliably.

---

## The Core Move: Separate Observation from Interpretation

Most debugging failures happen because someone conflates what they *see* with what they *conclude*.

"The button doesn't work" — is that observation or interpretation? It's interpretation. What you actually observe might be: "When I click the button, nothing visually changes and no network request appears in the console."

That specificity matters enormously. "Nothing works" is almost impossible to debug. "This specific thing happens when I do this specific action under these specific conditions" is tractable.

**Before you start debugging anything, write down:**
1. What you expected to happen (precisely)
2. What actually happened (precisely, as observed, not interpreted)
3. Under what conditions

If you can't do this clearly, you're not ready to debug yet.

---

## The Scientific Method, Applied

Debugging is hypothesis testing. That's all it is.

**Form a hypothesis.** Based on what you know, what might explain the gap between expected and actual? Generate multiple candidates. Don't commit to one yet.

**Design a test.** What would you observe if hypothesis A is true? What would you observe if it's false? A test that can't distinguish between outcomes is useless.

**Run the test.** Change one thing. Only one. If you change multiple things and the problem disappears, you don't know what fixed it — which means you don't know what the problem was.

**Update your model.** What does the result tell you? Which hypotheses are now less likely? Which are more likely? What new hypotheses does this suggest?

Repeat.

---

## The Most Common Mistake: Starting Too Far In

People almost always start debugging at the wrong level of abstraction — too deep in the system, too far from the input.

If something unexpected is happening, trace back to the first place something diverges from expectation. Not the last place. The *first* place.

In code: add logging at the entry point before you dig into implementation details. The bug is often not where you think it is.

In arguments: find the first premise you disagree with, not the conclusion. Attacking the conclusion while accepting all the premises doesn't work.

In interpersonal situations: find where the shared understanding broke down, not where the conflict surfaced. The conflict surfaced because of something that happened earlier.

---

## Rubber Duck Debugging

This actually works, and understanding why tells you something important.

When you explain a problem to someone else — or even to an inanimate object — you're forced to slow down and articulate every step. You can't skip over the parts that "obviously" couldn't be the problem. You have to say them out loud.

And very often, in saying them out loud, you hear the assumption you made that you hadn't examined. You hear the step you skipped. You hear yourself say something that sounds wrong as soon as it's spoken.

The rubber duck works because articulation is thinking. When you're debugging silently in your own head, you mostly revisit the same paths. When you explain it, you're forced to build it from scratch.

If you're stuck: explain the problem out loud, in full, to someone or something that can't help you.

---

## The Hardest Part: Questioning Your Assumptions

Every bug exists because someone assumed something that turned out to be false. That's what a bug is — a violated assumption.

The bugs that are hardest to find are the ones where you assumed something so foundational that you don't even know you assumed it.

"Obviously the function is being called" — is it? Add a log at the entry point.
"Obviously the data is in the right format" — is it? Log the data.
"Obviously this library does what I think it does" — does it? Read the docs, not the summary you remember.

The discipline is: when you're stuck, go back to questioning things you "obviously" know. At least one of them is wrong. Find it.

---

## A Practical Checklist for Being Stuck

1. Can I precisely state what I expected vs. what I observed?
2. Have I isolated the problem to the smallest possible scope?
3. What's the most recent change? (Problems often correlate with recent changes.)
4. What assumption am I most confident in? (Examine that one.)
5. Have I explained this out loud to someone or something?
6. Have I read the actual documentation, not my memory of it?
7. Have I searched for the exact error message I'm seeing?
8. Have I slept on it? (This one is underrated.)

---

## On Not Solving Problems You Don't Have

Some of the most time-consuming debugging sessions are for problems that weren't the actual problem.

The symptom pointed somewhere. You went there. You fixed something. The symptom went away. But the actual cause was somewhere else, and it's still there, and it'll surface again in a different form.

Before you declare victory: does your fix actually address the root cause, or does it mask the symptom? Both might be acceptable depending on the situation — but be honest about which one you did.
