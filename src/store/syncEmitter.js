/**
 * syncEmitter — lightweight event bus for sync lifecycle events.
 *
 * After every successful syncWithServer() call, syncStore emits 'syncComplete'.
 * Any component or store that needs fresh counts can subscribe via
 *   syncEmitter.on('syncComplete', callback)
 *
 * This prevents Zustand counts from sitting stale after background sync completes.
 */
class SyncEmitter {
  constructor() {
    this._listeners = {};
  }

  /**
   * Subscribe to an event.
   * @param {string} event - Event name (e.g. 'syncComplete', 'syncError', 'syncStart')
   * @param {Function} callback - Handler function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this._listeners[event]) {
      this._listeners[event] = [];
    }
    this._listeners[event].push(callback);

    // Return unsubscribe function for easy cleanup in useEffect
    return () => {
      this._listeners[event] = this._listeners[event].filter(
        (cb) => cb !== callback
      );
    };
  }

  /**
   * Emit an event to all subscribers.
   * @param {string} event - Event name
   * @param {*} data - Optional data to pass to callbacks
   */
  emit(event, data) {
    const callbacks = this._listeners[event];
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(data);
        } catch (error) {
          console.warn(`[syncEmitter] Error in '${event}' handler:`, error);
        }
      });
    }
  }

  /**
   * Remove all listeners for an event (or all events).
   * @param {string} [event] - If omitted, removes all listeners
   */
  off(event) {
    if (event) {
      delete this._listeners[event];
    } else {
      this._listeners = {};
    }
  }
}

const syncEmitter = new SyncEmitter();
export default syncEmitter;
