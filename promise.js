// Написати свою імплементацію класу Promise
// Має називатись MyPromise і працювати аналогічно і мати підтримку методів: then, catch та finnaly + їх чейнінг.
// Має бути написано з використанням класів - https://developer.mozilla.org/ru/docs/Web/JavaScript/Reference/Global_Objects/Promise
// Більше деталей не даю - все інше на власний розсуд
class MyPromise {
    _state = 'pending';
    _result = undefined;
    _resolveQueue = [];
    _rejectQueue = [];
    _locked = false;

    constructor(resolver) {
        if (typeof resolver !== 'function') {
            throw new TypeError('Promise resolver undefined is not a function');
        }
        try {
            resolver(this.resolve, this.reject);
        } catch (error) {
            this.reject(error);
        }
    }

    get state() {
        return this._state;
    }

    set state(val) {
        if (this._state !== 'pending') return;
        this._state = val;
    }

    resolve = (value) => {
        if (this._locked) return;
        if (value === this) {
            return this.reject(new TypeError('Chaining cycle detected'));
        }
        if (this.state === 'pending') {
            this._locked = true;
            if (this.#isPromiseInstance(value)) {
                value.then(
                    (res) => this.#resolve(res),
                    (err) => this.#reject(err)
                );
            } else {
                this.#resolve(value);
            }
        }
    };

    reject = (err) => {
        if (this._locked) return;
        if (this.state === 'pending') {
            this.#reject(err);
        }
    };

    then = (onFulfilled, onRejected) => {
        const promiseRef = { current: undefined };
        const promise = new MyPromise((resolve, reject) => {
            const processArgs = {
                onFulfilled,
                onRejected,
                resolve,
                reject,
                promiseRef,
            };
            switch (this.state) {
                case 'fulfilled':
                    this.#processFulfill(processArgs);
                    break;
                case 'rejected':
                    this.#processReject(processArgs);
                    break;
                case 'pending':
                    this._resolveQueue.push(() =>
                        this.#processFulfill(processArgs)
                    );
                    this._rejectQueue.push(() =>
                        this.#processReject(processArgs)
                    );
                    break;
            }
        });
        promiseRef.current = promise;
        return promise;
    };

    catch = (onRejected) => this.then(undefined, onRejected);

    finally = (callback) => {
        const onFulfilledWrapper = (value) => {
            if (typeof callback !== 'function') {
                return value;
            }
            const payload = callback();
            return this.#isPromiseInstance(payload)
                ? payload.then(() => value)
                : value;
        };

        const onRejectedWrapper = (err) => {
            if (typeof callback !== 'function') {
                throw err;
            }
            const payload = callback();
            if (this.#isPromiseInstance(payload)) {
                return payload.then(() => {
                    throw err;
                });
            }
            throw err;
        };

        return this.then(onFulfilledWrapper, onRejectedWrapper);
    };

    #resolve = (value) => {
        this.state = 'fulfilled';
        this._result = value;
        this._resolveQueue.forEach((exc) => exc());
        this.#clearQueue();
    };

    #reject = (err) => {
        this.state = 'rejected';
        this._result = err;
        this._locked = true;
        this._rejectQueue.forEach((exc) => exc());
        this.#clearQueue();
    };

    #processFulfill = ({ onFulfilled, resolve, reject, promiseRef }) => {
        queueMicrotask(() => {
            try {
                if (typeof onFulfilled !== 'function') {
                    return resolve(this._result);
                }
                const payload = onFulfilled(this._result);
                if (payload === promiseRef.current) {
                    return reject(new TypeError('Chaining cycle detected'));
                }
                if (this.#isPromiseInstance(payload)) {
                    payload.then(
                        (res) => resolve(res),
                        (err) => reject(err)
                    );
                } else {
                    resolve(payload);
                }
            } catch (error) {
                reject(error);
            }
        });
    };

    #processReject = ({ onRejected, resolve, reject, promiseRef }) => {
        queueMicrotask(() => {
            try {
                if (typeof onRejected !== 'function') {
                    return reject(this._result);
                }
                const payload = onRejected(this._result);
                if (payload === promiseRef.current) {
                    return reject(new TypeError('Chaining cycle detected'));
                }
                if (this.#isPromiseInstance(payload)) {
                    payload.then(
                        (res) => resolve(res),
                        (err) => reject(err)
                    );
                } else {
                    resolve(payload);
                }
            } catch (error) {
                reject(error);
            }
        });
    };

    #isPromiseInstance = (x) => {
        const isPromise = x instanceof MyPromise || x instanceof Promise;
        const isThenable =
            x &&
            (typeof x === 'function' || typeof x === 'object') &&
            'then' in x &&
            typeof x.then === 'function';

        return isPromise || isThenable;
    };

    #clearQueue = () => {
        this._resolveQueue = [];
        this._rejectQueue = [];
    };
}
let native = true;
// native = false;

const test = new (native ? Promise : MyPromise)((resolve, reject) => {
    resolve(5);
    reject(0);
})
    .then((res) => {
        return res - 5;
    })
    .then((res) => {
        console.log(res);
        return res;
    });

test.then((res) => console.log(res));

console.log(`${native ? 'Promise' : 'My Promise'}`);
