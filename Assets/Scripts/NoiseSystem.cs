using System;
using UnityEngine;

namespace SurvivalHouse
{
    public readonly struct NoiseEvent
    {
        public NoiseEvent(Vector3 position, float radius, string reason)
        {
            Position = position;
            Radius = radius;
            Reason = reason;
        }

        public Vector3 Position { get; }
        public float Radius { get; }
        public string Reason { get; }
    }

    public static class NoiseSystem
    {
        public static event Action<NoiseEvent> NoiseEmitted;

        public static void Emit(Vector3 position, float radius, string reason)
        {
            NoiseEmitted?.Invoke(new NoiseEvent(position, radius, reason));
        }
    }
}
