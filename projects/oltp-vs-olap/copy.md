# OLTP vs OLAP: two databases, two different jobs — post copy

Brand: **LifeTech Facts** · voice: Direct and concrete. No hype, no filler. Sentence case. Second person. Name the real service and the real cost.

> Drafted from `content.json`. Read it, cut it, then post. Character counts are the platform ceiling, not a target.

---

## 6 OLTP vs OLAP: what each database is actually for

**Images**
- `projects/oltp-vs-olap/out/design/two-databases--sheet--4x5.png` — sheet · 4:5

**Alt text**
> 6 OLTP vs OLAP: what each database is actually for. Shape of the query, Storage layout, Answer time, What the data does, Who is asking, What you run. Run the second kind of query on the first kind of database and your users feel it.

### Instagram  ·  424/2200
_Hook on line one. Short paragraphs. CTA. Hashtags below a separator._

```
6 OLTP vs OLAP: what each database is actually for

6 differences between the one that runs your app and the one that explains it.

- Shape of the query
- Storage layout
- Answer time
- What the data does
- Who is asking
- What you run

Run the second kind of query on the first kind of database and your users feel it.

Follow for more — @lifetechfacts.

—
#data #lifetechfacts — add 8 more in content.json → tags[]
```

### Facebook  ·  423/2200
_Same body as Instagram, far fewer hashtags._

```
6 OLTP vs OLAP: what each database is actually for

6 differences between the one that runs your app and the one that explains it.

- Shape of the query
- Storage layout
- Answer time
- What the data does
- Who is asking
- What you run

Run the second kind of query on the first kind of database and your users feel it.

Follow for more — lifetechfacts.

—
#data #lifetechfacts — add 1 more in content.json → tags[]
```

### YouTube Community  ·  378/1200
_Short. Poll-shaped when the content suits it._

```
6 OLTP vs OLAP: what each database is actually for

6 differences between the one that runs your app and the one that explains it.

- Shape of the query
- Storage layout
- Answer time
- What the data does
- Who is asking
- What you run

Run the second kind of query on the first kind of database and your users feel it.

Follow for more — @lifetechfacts.

—
#data #lifetechfacts
```

---

## 4 How analytics data gets out of your app database

**Images**
- `projects/oltp-vs-olap/out/design/the-flow--diagram--4x5.png` — diagram · 4:5

**Alt text**
> 4 How analytics data gets out of your app database. App database, ETL pipeline, Data warehouse, BI tools. Point a dashboard straight at production and you have skipped every step that made this safe.

### Instagram  ·  421/2200
_Hook on line one. Short paragraphs. CTA. Hashtags below a separator._

```
4 How analytics data gets out of your app database

4 hops, and the last one never touches production.

- App database (OLTP)
- ETL pipeline (Extract, transform, load)
- Data warehouse (OLAP)
- BI tools (The answers)

Point a dashboard straight at production and you have skipped every step that made this safe.

Follow for more — @lifetechfacts.

—
#pipelines #lifetechfacts — add 8 more in content.json → tags[]
```

### Facebook  ·  420/2200
_Same body as Instagram, far fewer hashtags._

```
4 How analytics data gets out of your app database

4 hops, and the last one never touches production.

- App database (OLTP)
- ETL pipeline (Extract, transform, load)
- Data warehouse (OLAP)
- BI tools (The answers)

Point a dashboard straight at production and you have skipped every step that made this safe.

Follow for more — lifetechfacts.

—
#pipelines #lifetechfacts — add 1 more in content.json → tags[]
```

### YouTube Community  ·  375/1200
_Short. Poll-shaped when the content suits it._

```
4 How analytics data gets out of your app database

4 hops, and the last one never touches production.

- App database (OLTP)
- ETL pipeline (Extract, transform, load)
- Data warehouse (OLAP)
- BI tools (The answers)

Point a dashboard straight at production and you have skipped every step that made this safe.

Follow for more — @lifetechfacts.

—
#pipelines #lifetechfacts
```

---

## 3 Why one dashboard query can take production down

**Images**
- `projects/oltp-vs-olap/out/design/why-it-breaks--list-blocks--4x5.png` — list-blocks · 4:5

**Alt text**
> 3 Why one dashboard query can take production down. They scan everything, They hold on, They eat the machine. The report finishes eventually. Your users are the ones who paid for it.

### Instagram  ·  611/2200
_Hook on line one. Short paragraphs. CTA. Hashtags below a separator._

```
3 Why one dashboard query can take production down

3 reasons. An analytical query is the opposite of what an OLTP database was tuned for.

- They scan everything (millions of rows per answer): Reads millions of rows to answer one question.
- They hold on (minutes, not milliseconds): A report runs for minutes while it aggregates.
- They eat the machine (CPU, memory, disk): The same CPU and I/O your users already paid for.

The report finishes eventually. Your users are the ones who paid for it.

Follow for more — @lifetechfacts.

—
#performance #lifetechfacts — add 8 more in content.json → tags[]
```

### Facebook  ·  610/2200
_Same body as Instagram, far fewer hashtags._

```
3 Why one dashboard query can take production down

3 reasons. An analytical query is the opposite of what an OLTP database was tuned for.

- They scan everything (millions of rows per answer): Reads millions of rows to answer one question.
- They hold on (minutes, not milliseconds): A report runs for minutes while it aggregates.
- They eat the machine (CPU, memory, disk): The same CPU and I/O your users already paid for.

The report finishes eventually. Your users are the ones who paid for it.

Follow for more — lifetechfacts.

—
#performance #lifetechfacts — add 1 more in content.json → tags[]
```

### YouTube Community  ·  565/1200
_Short. Poll-shaped when the content suits it._

```
3 Why one dashboard query can take production down

3 reasons. An analytical query is the opposite of what an OLTP database was tuned for.

- They scan everything (millions of rows per answer): Reads millions of rows to answer one question.
- They hold on (minutes, not milliseconds): A report runs for minutes while it aggregates.
- They eat the machine (CPU, memory, disk): The same CPU and I/O your users already paid for.

The report finishes eventually. Your users are the ones who paid for it.

Follow for more — @lifetechfacts.

—
#performance #lifetechfacts
```

---

## One table, two completely different queries

**Images**
- `projects/oltp-vs-olap/out/design/query-shapes--bento--4x5.png` — bento · 4:5

**Alt text**
> One table, two completely different queries. The second one belongs in the warehouse. Run it here and every user waits behind it.

### Instagram  ·  312/2200
_Hook on line one. Short paragraphs. CTA. Hashtags below a separator._

```
One table, two completely different queries

Same table, same machine. One finds a row; the other reads the whole thing.



The second one belongs in the warehouse. Run it here and every user waits behind it.

Follow for more — @lifetechfacts.

—
#sql #lifetechfacts — add 8 more in content.json → tags[]
```

### Facebook  ·  311/2200
_Same body as Instagram, far fewer hashtags._

```
One table, two completely different queries

Same table, same machine. One finds a row; the other reads the whole thing.



The second one belongs in the warehouse. Run it here and every user waits behind it.

Follow for more — lifetechfacts.

—
#sql #lifetechfacts — add 1 more in content.json → tags[]
```

### YouTube Community  ·  266/1200
_Short. Poll-shaped when the content suits it._

```
One table, two completely different queries

Same table, same machine. One finds a row; the other reads the whole thing.



The second one belongs in the warehouse. Run it here and every user waits behind it.

Follow for more — @lifetechfacts.

—
#sql #lifetechfacts
```

---

## 6 How to split analytics off production without a data team

**Images**
- `projects/oltp-vs-olap/out/design/small-stack--dense-list--4x5.png` — dense-list · 4:5

**Alt text**
> 6 How to split analytics off production without a data team. Read replica, Metabase, Redash, BigQuery, Snowflake, Power BI. The split matters more than the stack. A replica and Metabase already beats querying production.

### Instagram  ·  394/2200
_Hook on line one. Short paragraphs. CTA. Hashtags below a separator._

```
6 How to split analytics off production without a data team

6 tools, and every one plugs into what you already run.

- Read replica
- Metabase
- Redash
- BigQuery
- Snowflake
- Power BI

The split matters more than the stack. A replica and Metabase already beats querying production.

Follow for more — @lifetechfacts.

—
#analytics #lifetechfacts — add 8 more in content.json → tags[]
```

### Facebook  ·  393/2200
_Same body as Instagram, far fewer hashtags._

```
6 How to split analytics off production without a data team

6 tools, and every one plugs into what you already run.

- Read replica
- Metabase
- Redash
- BigQuery
- Snowflake
- Power BI

The split matters more than the stack. A replica and Metabase already beats querying production.

Follow for more — lifetechfacts.

—
#analytics #lifetechfacts — add 1 more in content.json → tags[]
```

### YouTube Community  ·  348/1200
_Short. Poll-shaped when the content suits it._

```
6 How to split analytics off production without a data team

6 tools, and every one plugs into what you already run.

- Read replica
- Metabase
- Redash
- BigQuery
- Snowflake
- Power BI

The split matters more than the stack. A replica and Metabase already beats querying production.

Follow for more — @lifetechfacts.

—
#analytics #lifetechfacts
```
