using UnityEngine;

namespace SurvivalHouse
{
    public abstract class Interactable : MonoBehaviour
    {
        [SerializeField] private string prompt = "Interact";

        public virtual string Prompt => prompt;

        public abstract void Interact(PlayerController player);

        protected void SetPrompt(string value)
        {
            prompt = value;
        }
    }
}
