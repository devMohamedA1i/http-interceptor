export type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export interface InterceptorContext {
  request: Request;
  fetchFn: FetchFn;
}

export type RequestInterceptor = (req: Request) => Request | Promise<Request>;
export type ResponseInterceptor = (res: Response, req: Request) => Response | Promise<Response>;

export interface PipelineOptions {
  fetchFn?: FetchFn;
}

export class HttpPipeline {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];

  constructor(private options: PipelineOptions = {}) {}

  useRequest(interceptor: RequestInterceptor): this {
    this.requestInterceptors.push(interceptor);
    return this;
  }

  useResponse(interceptor: ResponseInterceptor): this {
    this.responseInterceptors.push(interceptor);
    return this;
  }

  async fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const fetchFn = this.options.fetchFn ?? fetch;
    let request = new Request(input as RequestInfo, init);
    for (const interceptor of this.requestInterceptors) {
      request = await interceptor(request);
    }
    let response = await fetchFn(request);
    for (const interceptor of [...this.responseInterceptors].reverse()) {
      response = await interceptor(response, request);
    }
    return response;
  }
}

export function authInterceptor(token: string | (() => string | Promise<string>)): RequestInterceptor {
  return async (req) => {
    const value = typeof token === 'function' ? await token() : token;
    const headers = new Headers(req.headers);
    headers.set('Authorization', `Bearer ${value}`);
    return new Request(req, { headers });
  };
}

export function traceInterceptor(traceId: () => string): RequestInterceptor {
  return (req) => {
    const headers = new Headers(req.headers);
    if (!headers.has('x-trace-id')) headers.set('x-trace-id', traceId());
    return new Request(req, { headers });
  };
}

export function timingInterceptor(now: () => number = Date.now): ResponseInterceptor {
  return async (res, req) => {
    const headers = new Headers(res.headers);
    headers.set('x-request-url', req.url);
    const cloneInit: ResponseInit = { status: res.status, statusText: res.statusText, headers };
    void now;
    return new Response(res.body, cloneInit);
  };
}

export function retryOnStatusInterceptor(
  statuses: number[],
  times: number,
  pipelineFetch: (req: Request) => Promise<Response>,
): ResponseInterceptor {
  return async (res, req) => {
    let current = res;
    let remaining = times;
    while (statuses.includes(current.status) && remaining > 0) {
      remaining -= 1;
      current = await pipelineFetch(req.clone());
    }
    return current;
  };
}
