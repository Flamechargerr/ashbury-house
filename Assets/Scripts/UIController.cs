using System.Collections;
using UnityEngine;
using UnityEngine.UI;

namespace SurvivalHouse
{
    public sealed class UIController : MonoBehaviour
    {
        public static UIController Instance { get; private set; }

        [SerializeField] private Text promptText;
        [SerializeField] private Text inventoryText;
        [SerializeField] private Text dayText;
        [SerializeField] private Text messageText;
        [SerializeField] private Text practiceText;
        [SerializeField] private GameObject endPanel;
        [SerializeField] private Text endText;

        private Coroutine messageRoutine;

        private void Awake()
        {
            Instance = this;
            SetPrompt(null);
            SetInventory(null);
            if (endPanel != null)
            {
                endPanel.SetActive(false);
            }
        }

        public void SetPrompt(string prompt)
        {
            if (promptText != null)
            {
                promptText.text = string.IsNullOrWhiteSpace(prompt) ? string.Empty : prompt;
            }
        }

        public void SetInventory(string itemName)
        {
            if (inventoryText != null)
            {
                inventoryText.text = string.IsNullOrWhiteSpace(itemName) ? "Holding: Empty" : $"Holding: {itemName}";
            }
        }

        public void SetDay(int currentDay, int maxDays)
        {
            if (dayText != null)
            {
                dayText.text = $"Day {currentDay}/{maxDays}";
            }
        }

        public void SetPractice(bool enabled)
        {
            if (practiceText != null)
            {
                practiceText.text = enabled ? "Practice Mode" : string.Empty;
            }
        }

        public void FlashMessage(string message)
        {
            if (messageText == null)
            {
                return;
            }

            if (messageRoutine != null)
            {
                StopCoroutine(messageRoutine);
            }

            messageRoutine = StartCoroutine(MessageRoutine(message));
        }

        public void ShowEnd(string message)
        {
            if (endPanel != null)
            {
                endPanel.SetActive(true);
            }

            if (endText != null)
            {
                endText.text = message;
            }
        }

        private IEnumerator MessageRoutine(string message)
        {
            messageText.text = message;
            yield return new WaitForSeconds(2f);
            messageText.text = string.Empty;
        }
    }
}
