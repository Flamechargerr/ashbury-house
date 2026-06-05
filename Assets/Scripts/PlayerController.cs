using UnityEngine;

namespace SurvivalHouse
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class PlayerController : MonoBehaviour
    {
        [Header("View")]
        [SerializeField] private Camera playerCamera;
        [SerializeField] private float lookSensitivity = 2.2f;
        [SerializeField] private float interactDistance = 2.4f;

        [Header("Movement")]
        [SerializeField] private float walkSpeed = 3.2f;
        [SerializeField] private float runSpeed = 5.3f;
        [SerializeField] private float crouchSpeed = 1.7f;
        [SerializeField] private float gravity = -18f;
        [SerializeField] private float standingHeight = 1.8f;
        [SerializeField] private float crouchHeight = 1.05f;

        [Header("Noise")]
        [SerializeField] private float runNoiseRadius = 8f;
        [SerializeField] private float runNoiseInterval = 0.55f;

        public Inventory Inventory { get; private set; }
        public bool IsHidden { get; private set; }
        public HidingSpot CurrentHidingSpot { get; private set; }
        public Camera PlayerCamera => playerCamera;

        private CharacterController controller;
        private Vector3 velocity;
        private float pitch;
        private float nextRunNoiseTime;
        private bool inputLocked;

        private void Awake()
        {
            controller = GetComponent<CharacterController>();
            Inventory = GetComponent<Inventory>();
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.Escape))
            {
                Cursor.lockState = CursorLockMode.None;
                Cursor.visible = true;
            }

            if (inputLocked)
            {
                return;
            }

            if (IsHidden)
            {
                if (Input.GetKeyDown(KeyCode.E))
                {
                    CurrentHidingSpot.Exit(this);
                }

                return;
            }

            Look();
            Move();
            Interact();

            if (Input.GetKeyDown(KeyCode.Q))
            {
                Inventory.DropHeld(playerCamera.transform);
            }
        }

        public void TeleportTo(Transform spawn)
        {
            controller.enabled = false;
            transform.SetPositionAndRotation(spawn.position, spawn.rotation);
            velocity = Vector3.zero;
            pitch = 0f;
            playerCamera.transform.localRotation = Quaternion.identity;
            controller.enabled = true;
        }

        public void EnterHidingSpot(HidingSpot spot, Transform hidePoint)
        {
            IsHidden = true;
            CurrentHidingSpot = spot;
            controller.enabled = false;
            transform.SetPositionAndRotation(hidePoint.position, hidePoint.rotation);
            playerCamera.transform.localRotation = Quaternion.identity;
            UIController.Instance?.SetPrompt("Press E to leave");
        }

        public void ExitHidingSpot(Transform exitPoint)
        {
            IsHidden = false;
            CurrentHidingSpot = null;
            controller.enabled = false;
            transform.SetPositionAndRotation(exitPoint.position, exitPoint.rotation);
            controller.enabled = true;
            UIController.Instance?.SetPrompt(null);
        }

        public void SetInputLocked(bool locked)
        {
            inputLocked = locked;
        }

        private void Look()
        {
            float yaw = Input.GetAxis("Mouse X") * lookSensitivity;
            pitch -= Input.GetAxis("Mouse Y") * lookSensitivity;
            pitch = Mathf.Clamp(pitch, -78f, 78f);

            transform.Rotate(Vector3.up * yaw);
            playerCamera.transform.localRotation = Quaternion.Euler(pitch, 0f, 0f);
        }

        private void Move()
        {
            bool crouching = Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.C);
            bool running = Input.GetKey(KeyCode.LeftShift) && !crouching;

            controller.height = Mathf.Lerp(controller.height, crouching ? crouchHeight : standingHeight, Time.deltaTime * 12f);
            controller.center = new Vector3(0f, controller.height * 0.5f, 0f);

            float speed = crouching ? crouchSpeed : running ? runSpeed : walkSpeed;
            Vector3 input = new Vector3(Input.GetAxisRaw("Horizontal"), 0f, Input.GetAxisRaw("Vertical"));
            input = Vector3.ClampMagnitude(input, 1f);
            Vector3 move = transform.TransformDirection(input) * speed;
            controller.Move(move * Time.deltaTime);

            if (controller.isGrounded && velocity.y < 0f)
            {
                velocity.y = -2f;
            }

            velocity.y += gravity * Time.deltaTime;
            controller.Move(velocity * Time.deltaTime);

            if (running && input.sqrMagnitude > 0.05f && Time.time >= nextRunNoiseTime)
            {
                nextRunNoiseTime = Time.time + runNoiseInterval;
                NoiseSystem.Emit(transform.position, runNoiseRadius, "Running");
            }
        }

        private void Interact()
        {
            if (!Physics.Raycast(playerCamera.transform.position, playerCamera.transform.forward, out RaycastHit hit, interactDistance))
            {
                UIController.Instance?.SetPrompt(null);
                return;
            }

            Interactable target = hit.collider.GetComponentInParent<Interactable>();
            UIController.Instance?.SetPrompt(target != null ? $"E - {target.Prompt}" : null);

            if (target != null && Input.GetKeyDown(KeyCode.E))
            {
                target.Interact(this);
            }
        }
    }
}
