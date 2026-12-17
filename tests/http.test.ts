import { describe, expect, it } from 'vitest';
import { authInterceptor, HttpPipeline, timingInterceptor, traceInterceptor } from '../src/index';

function captureFetch() {
  const seen: string[] = [];
  const fetchFn = async (input: RequestInfo | URL): Promise<Response> => {
    const req = input as Request;
    seen.push(`${req.headers.get('authorization') ?? ''}|${req.headers.get('x-trace-id') ?? ''}`);
    return new Response('ok', { status: 200 });
  };
  return { seen, fetchFn };
}

describe('HttpPipeline', () => {
  it('runs request interceptors in order and injects auth/trace', async () => {
    const { seen, fetchFn } = captureFetch();
    const pipeline = new HttpPipeline({ fetchFn })
      .useRequest(authInterceptor('secret-token'))
      .useRequest(traceInterceptor(() => 'trace-123'));
    const res = await pipeline.fetch('https://api.example.test/items');
    expect(res.status).toBe(200);
    expect(seen[0]).toBe('Bearer secret-token|trace-123');
  });

  it('response interceptors run in reverse order', async () => {
    const order: string[] = [];
    const pipeline = new HttpPipeline({ fetchFn: async () => new Response('x') })
      .useResponse(async (res) => { order.push('first'); return res; })
      .useResponse(async (res) => { order.push('second'); return res; });
    await pipeline.fetch('https://api.example.test/');
    expect(order).toEqual(['second', 'first']);
  });

  it('timing interceptor annotates responses', async () => {
    const pipeline = new HttpPipeline({ fetchFn: async () => new Response('ok') })
      .useResponse(timingInterceptor());
    const res = await pipeline.fetch('https://api.example.test/ping');
    expect(res.headers.get('x-request-url')).toBe('https://api.example.test/ping');
    expect(await res.text()).toBe('ok');
  });
});
