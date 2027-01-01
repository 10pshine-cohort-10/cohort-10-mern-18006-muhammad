export function createResponse() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
}

export function createRequest({ body = {}, headers = {}, params = {}, user } = {}) {
    return {
        body,
        headers,
        params,
        user: user || { _id: "64b000000000000000000001" },
    };
}
