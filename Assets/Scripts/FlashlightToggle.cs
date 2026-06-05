using UnityEngine;

namespace SurvivalHouse
{
    public sealed class FlashlightToggle : MonoBehaviour
    {
        [SerializeField] private Light flashlight;

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.F) && flashlight != null)
            {
                flashlight.enabled = !flashlight.enabled;
            }
        }
    }
}
