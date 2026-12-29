// One link per guest. Signaling is a single opaque string each way, scoped by
// the caller to the current room and player. There is no renegotiation.
globalThis.PinLink = class PinLink {
  constructor({host, signal, receive}) {
    this.host = host;
    this.signal = signal;
    this.receive = receive;
    this.closed = false;
  }

  get ready() {
    return !this.closed && this.channel?.readyState === 'open' &&
      this.pc.connectionState !== 'disconnected';
  }

  send(text) {
    if (!this.ready || typeof text !== 'string' || !text.length ||
        text.length > (this.host ? 8192 : 512) || this.channel.bufferedAmount > 8192) return false;
    try {
      this.channel.send(text);
      return true;
    } catch {
      return false;
    }
  }

  _attach(channel) {
    if (this.closed || this.channel || channel.label !== 'pin') {
      channel.close();
      return;
    }
    this.channel = channel;
    channel.onclose = channel.onerror = () => this.close();
    channel.onmessage = ({data}) => {
      if (!this.closed && typeof data === 'string' && data.length &&
          data.length <= (this.host ? 512 : 8192)) this.receive(data);
    };
  }

  _connect() {
    const pc = this.pc = new RTCPeerConnection({
      iceServers: [{urls: 'stun:stun.cloudflare.com:3478'}]
    });
    pc.ondatachannel = ({channel}) => this._attach(channel);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.close();
    };
    return pc;
  }

  async start() {
    if (!this.host || this.closed || this.pc) return false;
    try {
      const pc = this._connect();
      this.id = crypto.getRandomValues(new Uint32Array(3)).join('-');
      this._attach(pc.createDataChannel('pin', {ordered: false, maxRetransmits: 0}));
      return await this._publish(await pc.createOffer());
    } catch {
      this.close();
      return false;
    }
  }

  async accept(text) {
    if (this.closed || this.accepted || typeof text !== 'string' || text.length > 16384) return false;
    let message;
    try { message = JSON.parse(text); } catch { return false; }
    const {type, sdp, id} = message || {};
    if (type !== (this.host ? 'answer' : 'offer') ||
        typeof id !== 'string' || !/^\d{1,10}-\d{1,10}-\d{1,10}$/.test(id) ||
        (this.host && (!this.published || id !== this.id)) ||
        typeof sdp !== 'string' || !/^m=application /m.test(sdp) || /^m=(?!application )/m.test(sdp)) return false;
    // A poll may return the same description again while the first is in flight.
    this.accepted = true;
    this.id = id;
    try {
      const pc = this.host ? this.pc : this._connect();
      await pc.setRemoteDescription({type, sdp});
      if (this.closed || this.host) return !this.closed;
      return await this._publish(await pc.createAnswer());
    } catch {
      this.close();
      return false;
    }
  }

  async _publish(description) {
    if (this.closed) return false;
    const pc = this.pc;
    await pc.setLocalDescription(description);
    if (!this.closed && pc.iceGatheringState !== 'complete') {
      // If STUN is blocked, publish the candidates already available at the deadline.
      await new Promise(resolve => {
        const finish = this.stopGathering = () => {
          clearTimeout(timer);
          pc.onicegatheringstatechange = this.stopGathering = null;
          resolve();
        };
        const timer = setTimeout(finish, 3000);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') finish();
        };
      });
    }
    if (this.closed) return false;
    const {type, sdp} = pc.localDescription;
    const text = JSON.stringify({type, sdp, id: this.id});
    if (text.length > 16384 || !/^a=candidate:/m.test(sdp)) {
      this.close();
      return false;
    }
    this.published = true;
    if (await this.signal(text) === false) this.close();
    return !this.closed;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.stopGathering?.();
    const {channel, pc} = this;
    if (channel) {
      channel.onmessage = channel.onclose = channel.onerror = null;
      try { channel.close(); } catch {}
    }
    if (pc) {
      pc.ondatachannel = pc.onconnectionstatechange = null;
      try { pc.close(); } catch {}
    }
  }
};
