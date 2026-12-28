import { friendly } from './lib/friendly.js'
import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, AudioLines, LoaderCircle } from 'lucide-react'

function playSoftChime(kind = 'start') {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const now = context.currentTime
    const notes = kind === 'start' ? [523.25, 783.99] : [659.25, 440]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.055)
      gain.gain.setValueAtTime(0.0001, now + index * 0.055)
      gain.gain.exponentialRampToValueAtTime(0.035, now + index * 0.055 + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.055 + 0.24)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now + index * 0.055)
      oscillator.stop(now + index * 0.055 + 0.26)
    })
    window.setTimeout(() => context.close().catch(() => {}), 500)
  } catch {
    // Audio feedback is optional; voice chat must still work without it.
  }
}

function floatToBase64Pcm(floatSamples) {
  const pcm = new Int16Array(floatSamples.length)
  for (let i = 0; i < floatSamples.length; i++) {
    const sample = Math.max(-1, Math.min(1, floatSamples[i]))
    pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff
  }
  const bytes = new Uint8Array(pcm.buffer)
  let binary = ''
  const step = 0x4000
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + step, bytes.length)))
  }
  return btoa(binary)
}

function resampleTo16k(input, sourceRate) {
  if (sourceRate === 16000) return input
  const ratio = sourceRate / 16000
  const outputLength = Math.floor(input.length / ratio)
  const output = new Float32Array(outputLength)
  for (let i = 0; i < outputLength; i++) {
    const position = i * ratio
    const left = Math.floor(position)
    const right = Math.min(left + 1, input.length - 1)
    const fraction = position - left
    output[i] = input[left] * (1 - fraction) + input[right] * fraction
  }
  return output
}

export default function NexusLiveVoice({ accessToken, instrument, interval, onTranscript, onState, onError }) {
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const socketRef = useRef(null)
  const setupTimeoutRef = useRef(null)
  const streamRef = useRef(null)
  const inputContextRef = useRef(null)
  const outputContextRef = useRef(null)
  const processorRef = useRef(null)
  const sourceRef = useRef(null)
  const silentGainRef = useRef(null)
  const nextPlayTimeRef = useRef(0)
  const activeRef = useRef(false)
  const playbackSourcesRef = useRef(new Set())
  const instrumentRef = useRef(instrument)
  const intervalRef = useRef(interval)
  const onTranscriptRef = useRef(onTranscript)
  const onStateRef = useRef(onState)
  const onErrorRef = useRef(onError)

  useEffect(() => { instrumentRef.current = instrument }, [instrument])
  useEffect(() => { intervalRef.current = interval }, [interval])
  useEffect(() => { onTranscriptRef.current = onTranscript }, [onTranscript])
  useEffect(() => { onStateRef.current = onState }, [onState])
  useEffect(() => { onErrorRef.current = onError }, [onError])
  useEffect(() => { onStateRef.current?.(state) }, [state])

  function setVoiceState(next) {
    setState(next)
    onStateRef.current?.(next)
  }

  function stopPlayback() {
    playbackSourcesRef.current.forEach(source => {
      try { source.stop() } catch {}
    })
    playbackSourcesRef.current.clear()
    if (outputContextRef.current) nextPlayTimeRef.current = outputContextRef.current.currentTime
  }

  function cleanup() {
    activeRef.current = false
    if (setupTimeoutRef.current) {
      window.clearTimeout(setupTimeoutRef.current)
      setupTimeoutRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null
      processorRef.current.disconnect()
      processorRef.current = null
    }
    sourceRef.current?.disconnect()
    sourceRef.current = null
    silentGainRef.current?.disconnect()
    silentGainRef.current = null
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (socketRef.current) {
      const socket = socketRef.current
      socketRef.current = null
      try {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }))
        socket.close()
      } catch {}
    }
    inputContextRef.current?.close().catch(() => {})
    inputContextRef.current = null
    stopPlayback()
    outputContextRef.current?.close().catch(() => {})
    outputContextRef.current = null
  }

  useEffect(() => () => cleanup(), [])

  function playAudioChunk(base64) {
    const context = outputContextRef.current
    if (!context || !base64) return
    const binary = atob(base64)
    const samples = new Int16Array(Math.floor(binary.length / 2))
    for (let i = 0; i < samples.length; i++) {
      const low = binary.charCodeAt(i * 2)
      const high = binary.charCodeAt(i * 2 + 1)
      let value = (high << 8) | low
      if (value >= 0x8000) value -= 0x10000
      samples[i] = value
    }
    const buffer = context.createBuffer(1, samples.length, 24000)
    const channel = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    const startAt = Math.max(context.currentTime + 0.025, nextPlayTimeRef.current)
    nextPlayTimeRef.current = startAt + buffer.duration
    playbackSourcesRef.current.add(source)
    source.onended = () => playbackSourcesRef.current.delete(source)
    source.start(startAt)
    setVoiceState('speaking')
  }

  async function startSession() {
    if (state !== 'idle' && state !== 'error') return
    if (!accessToken) {
      const message = 'Please sign in again before starting a voice conversation.'
      setError(message)
      onErrorRef.current?.(message)
      return
    }
    setError('')
    activeRef.current = true
    setVoiceState('connecting')
    playSoftChime('start')
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('This browser does not support live microphone audio. Open Nexus in Chrome and allow microphone access.')
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      })
      if (!activeRef.current) { stream.getTracks().forEach(track => track.stop()); return }
      streamRef.current = stream
      const tokenResponse = await fetch('/api/voice/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({ instrument: instrumentRef.current, interval: intervalRef.current })
      })
      const tokenData = await tokenResponse.json().catch(() => ({}))
      if (!activeRef.current) return
      if (!tokenResponse.ok || !tokenData.token) throw new Error(tokenData.error || 'Could not prepare the secure voice session.')
      const inputContext = new AudioContextClass()
      const outputContext = new AudioContextClass()
      await Promise.all([inputContext.resume(), outputContext.resume()])
      inputContextRef.current = inputContext
      outputContextRef.current = outputContext
      nextPlayTimeRef.current = outputContext.currentTime
      const socketUrl = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=' + encodeURIComponent(tokenData.token)
      const socket = new WebSocket(socketUrl)
      socketRef.current = socket
      setupTimeoutRef.current = window.setTimeout(() => {
        if (!activeRef.current || socketRef.current !== socket || state !== 'connecting') return
        const message = 'Google Live AI did not finish connecting within 15 seconds. Please try again.'
        setError(message)
        onErrorRef.current?.(message)
        cleanup()
        setVoiceState('error')
      }, 15000)

      socket.onopen = () => {
        if (!activeRef.current) return
        socket.send(JSON.stringify({
          setup: {
            model: 'models/gemini-3.8-live',
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } },
              temperature: 0.75
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: { parts: [{ text: tokenData.systemInstruction || 'You are YUJAY Trading Nexus, a warm, natural, concise trading educator. Never invent current prices or promise profits.' }] }
          }
        }))
      }

      socket.onmessage = event => {
        if (!activeRef.current) return
        let message
        try { message = JSON.parse(event.data) } catch { return }
        if (message.setupComplete) {
          if (setupTimeoutRef.current) {
            window.clearTimeout(setupTimeoutRef.current)
            setupTimeoutRef.current = null
          }
          setVoiceState('listening')
          const inputSource = inputContext.createMediaStreamSource(stream)
          const processor = inputContext.createScriptProcessor(4096, 1, 1)
          const silentGain = inputContext.createGain()
          silentGain.gain.value = 0
          processor.onaudioprocess = audioEvent => {
            if (!activeRef.current || socket.readyState !== WebSocket.OPEN) return
            const samples = resampleTo16k(audioEvent.inputBuffer.getChannelData(0), inputContext.sampleRate)
            if (!samples.length) return
            socket.send(JSON.stringify({
              realtimeInput: {
                audio: { mimeType: 'audio/pcm;rate=16000', data: floatToBase64Pcm(samples) }
              }
            }))
          }
          inputSource.connect(processor)
          processor.connect(silentGain)
          silentGain.connect(inputContext.destination)
          sourceRef.current = inputSource
          processorRef.current = processor
          silentGainRef.current = silentGain
        }
        const content = message.serverContent
        if (content?.interrupted) stopPlayback()
        if (content?.inputTranscription?.text) {
          onTranscriptRef.current?.('user', content.inputTranscription.text)
        }
        if (content?.outputTranscription?.text) {
          onTranscriptRef.current?.('assistant', content.outputTranscription.text)
        }
        const parts = content?.modelTurn?.parts || []
        parts.forEach(part => {
          if (part.inlineData?.mimeType?.startsWith('audio/pcm')) playAudioChunk(part.inlineData.data)
        })
        if (content?.turnComplete && activeRef.current) setVoiceState('listening')
      }

      socket.onerror = () => {
        if (!activeRef.current) return
        const message = 'The live voice connection encountered a network error. Please try again.'
        setError(message)
        onErrorRef.current?.(message)
        cleanup()
        setVoiceState('error')
      }
      socket.onclose = event => {
        if (!activeRef.current) return
        const message = event.reason || `Google Live AI closed the connection (code ${event.code}). Tap the button to reconnect.`
        setError(message)
        cleanup()
        setVoiceState('error')
      }
    } catch (err) {
      if (!activeRef.current) return
      cleanup()
      const message = err?.message || 'Could not start the live voice conversation.'
      setError(message)
      onErrorRef.current?.(message)
      setVoiceState('error')
    }
  }

  function stopSession() {
    playSoftChime('stop')
    cleanup()
    setError('')
    setVoiceState('idle')
  }

  const active = ['connecting', 'listening', 'speaking'].includes(state)
  const label = state === 'connecting' ? 'Connecting securely…'
    : state === 'listening' ? 'Listening — speak naturally'
      : state === 'speaking' ? 'Nexus is replying — you can interrupt'
        : state === 'error' ? 'Voice connection needs attention'
          : 'Start a live voice conversation'

  return <div className="nexus-live-voice">
    <button type="button" className={'nexus-live-voice-button ' + state} onClick={active ? stopSession : startSession} aria-label={active ? 'End live voice conversation' : 'Start live voice conversation'} title={active ? 'End voice conversation' : 'Start voice conversation'}>
      <span className="nexus-live-voice-aura aura-one" />
      <span className="nexus-live-voice-aura aura-two" />
      <span className="nexus-live-voice-rings" />
      <span className="nexus-live-voice-core">
        {state === 'connecting' ? <LoaderCircle size={29} /> : active ? <AudioLines size={29} /> : state === 'error' ? <MicOff size={29} /> : <Mic size={29} />}
      </span>
    </button>
    <div className={'nexus-live-voice-label ' + state} aria-live="polite">{label}</div>
    {error && <p className="nexus-live-voice-error" role="alert">{friendly(error)}</p>}
    <p className="nexus-live-voice-hint">Two-way voice · Interrupt any time · End when finished</p>
  </div>
}
