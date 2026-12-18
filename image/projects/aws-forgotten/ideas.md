# Post ideas — AWS resources you forget to turn off

## Added later: `find-them` (code · terminal)

The set had no code card, on a topic that is almost entirely command line. `CLAUDE.md` calls a code
card the most useful thing this pipeline makes and says a set that could carry one and does not is
incomplete, so this one was added rather than leaving the gap.

**Every command was verified against the AWS CLI on this machine** (`aws-cli/2.34.53`), not written
from memory:

- `aws ec2 describe-instances`, `aws rds describe-db-instances` and `aws ec2 describe-nat-gateways`
  all confirmed real with `--generate-cli-skeleton`, which validates the operation without needing
  credentials.
- **`describe-nat-gateways` takes `--filter`, singular.** `--filters` is rejected outright with a
  usage error, while `describe-instances` and `describe-volumes` both take the plural. The skeleton
  confirms it: NAT gateways expose a `Filter` key, the other two expose `Filters`. This is the sort
  of thing that would have shipped wrong from memory, so the card calls it out in its own copy.
- Each `--query` expression was run through the CLI's JMESPath parser to confirm it compiles.

The existing `forgotten-resources` post is unchanged — still one idea rendered in four layouts, which
predates the one-design-per-post rule. Re-cutting it into four separate posts is still open.

## Re-cut as individual posts (2026-09-21)

The standalone pass in the morning fixed what a card *referred* to. This one fixed what a card
*says it is about*, so every card here can go out on its own day, in any order, with no sibling
and no caption. The rules are in `skills/new-image/references/design-rules.md` § Every card
stands alone; `npm run check-standalone` fails the render on a breach.

- The `forgotten-resources` callout said "check all four" while the card draws three items. It now names no count, so it is true on all four of that idea's variants.
