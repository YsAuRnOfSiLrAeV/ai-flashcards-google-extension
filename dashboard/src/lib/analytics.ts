import { query } from './db';

export type UsagePoint = {
  bucket: string;
  count: number;
  avg_latency_ms: number | null;
  error_rate: number;
};

export async function fetchUsageLast7Days(): Promise<UsagePoint[]> {
  return query<UsagePoint>(
    `
    with data as (
      select
        date_trunc('day', created_at) as bucket,
        count(*) filter (where event_type = 'generate') as total_requests,
        avg(latency_ms)::float as avg_latency_ms,
        count(*) filter (where status = 'error')::float /
          nullif(count(*), 0) as error_rate
      from events
      where created_at >= now() - interval '7 days'
      group by 1
      order by 1 asc
    )
    select 
      to_char(bucket, 'Mon DD') as bucket,
      total_requests::int as count,
      avg_latency_ms,
      coalesce(error_rate, 0)::float as error_rate
    from data
  `,
  );
}

