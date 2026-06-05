using System.Collections.Generic;
using System.Reflection;
using SurvivalHouse;
using Unity.AI.Navigation;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.AI;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

public static class GrannyMvpSceneBuilder
{
    [MenuItem("Tools/Survival House MVP/Build Greybox Scene")]
    public static void BuildScene()
    {
        Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        scene.name = "SurvivalHouseGreybox";

        GameObject root = new("Survival House MVP");
        Material floorMat = Material("MVP Floor", new Color(0.22f, 0.23f, 0.22f));
        Material wallMat = Material("MVP Walls", new Color(0.42f, 0.40f, 0.36f));
        Material dangerMat = Material("MVP Danger", new Color(0.55f, 0.08f, 0.06f));
        Material interactMat = Material("MVP Interactable", new Color(0.1f, 0.42f, 0.68f));
        Material itemMat = Material("MVP Items", new Color(0.9f, 0.72f, 0.28f));

        CreateLighting();

        GameObject level = new("Level");
        level.transform.SetParent(root.transform);

        CreateRoom(level.transform, "Bedroom", new Vector3(-6f, 0f, 3f), new Vector2(6f, 5f), floorMat, wallMat, openings: new[] { "E" });
        CreateRoom(level.transform, "Hall", new Vector3(0f, 0f, 3f), new Vector2(6f, 5f), floorMat, wallMat, openings: new[] { "W", "E", "S" });
        CreateRoom(level.transform, "Kitchen", new Vector3(6f, 0f, 3f), new Vector2(6f, 5f), floorMat, wallMat, openings: new[] { "W" });
        CreateRoom(level.transform, "Basement", new Vector3(0f, -3.2f, -4f), new Vector2(7f, 5f), floorMat, wallMat, openings: new[] { "N" });
        CreateRoom(level.transform, "Attic", new Vector3(0f, 3.2f, -4f), new Vector2(7f, 5f), floorMat, wallMat, openings: new[] { "S" });

        CreateRamp(level.transform, "Basement Stairs", new Vector3(0f, -1.6f, -0.8f), new Vector3(2.4f, 0.25f, 6f), new Vector3(28f, 0f, 0f), floorMat);
        CreateRamp(level.transform, "Attic Stairs", new Vector3(2.2f, 1.6f, -0.8f), new Vector3(2.2f, 0.25f, 6f), new Vector3(-28f, 0f, 0f), floorMat);
        CreateCube(level.transform, "Hidden Passage", new Vector3(-3.2f, 0.05f, -2f), new Vector3(1.2f, 0.1f, 6f), floorMat, false);

        Transform playerSpawn = Marker(root.transform, "Player Spawn", new Vector3(-6f, 0.2f, 3f), Quaternion.Euler(0f, 90f, 0f));
        Transform grannySpawn = Marker(root.transform, "Antagonist Spawn", new Vector3(6f, 0.1f, 3f), Quaternion.Euler(0f, -90f, 0f));

        PlayerController player = CreatePlayer(root.transform, playerSpawn);
        GrannyAI granny = CreateGranny(root.transform, grannySpawn, player, dangerMat);

        Transform[] patrolPoints =
        {
            Marker(root.transform, "Patrol Bedroom", new Vector3(-4f, 0.1f, 3f), Quaternion.identity),
            Marker(root.transform, "Patrol Hall", new Vector3(0f, 0.1f, 2f), Quaternion.identity),
            Marker(root.transform, "Patrol Kitchen", new Vector3(5f, 0.1f, 3f), Quaternion.identity),
            Marker(root.transform, "Patrol Basement", new Vector3(0f, -3.1f, -4f), Quaternion.identity),
            Marker(root.transform, "Patrol Attic", new Vector3(0f, 3.3f, -4f), Quaternion.identity)
        };
        Set(granny, "patrolPoints", patrolPoints);

        DoorLock padlock = CreateDoorLock(level.transform, "Padlock", new Vector3(0f, 1.4f, -0.2f), ItemType.PadlockKey, "Padlock", interactMat);
        DoorLock planks = CreateDoorLock(level.transform, "Wooden Planks", new Vector3(0f, 1f, -0.45f), ItemType.Hammer, "Planks", interactMat);
        DoorLock alarm = CreateDoorLock(level.transform, "Alarm Wires", new Vector3(0.8f, 1.8f, -0.35f), ItemType.Pliers, "Alarm", interactMat);
        FrontDoorEscape escape = CreateEscapeDoor(level.transform, new Vector3(0f, 1f, -0.75f), new[] { padlock, planks, alarm }, wallMat);

        CreateHidingSpot(level.transform, "Bedroom Bed", new Vector3(-7.5f, 0.35f, 4.2f), interactMat);
        CreateHidingSpot(level.transform, "Kitchen Cabinet", new Vector3(7.7f, 0.8f, 2.1f), interactMat);
        CreateHidingSpot(level.transform, "Attic Closet", new Vector3(-2.2f, 3.9f, -5.5f), interactMat);

        CreateCreakyBoard(level.transform, "Creaky Board Hall", new Vector3(-0.8f, 0.07f, 4.5f), dangerMat);
        CreateCreakyBoard(level.transform, "Creaky Board Basement", new Vector3(2.2f, -3.13f, -3.1f), dangerMat);

        CreateItemSpawner(root.transform, itemMat);
        CreateUI(root.transform);

        GameObject managerObject = new("Game Manager");
        managerObject.transform.SetParent(root.transform);
        GameManager manager = managerObject.AddComponent<GameManager>();
        Set(manager, "player", player);
        Set(manager, "antagonist", granny);
        Set(manager, "playerSpawn", playerSpawn);
        Set(manager, "antagonistSpawn", grannySpawn);

        NavMeshSurface surface = level.AddComponent<NavMeshSurface>();
        surface.collectObjects = CollectObjects.Children;
        surface.BuildNavMesh();

        Selection.activeGameObject = root;
        EditorSceneManager.MarkSceneDirty(scene);
        EditorUtility.DisplayDialog("Survival House MVP", "Greybox scene built. Save it under Assets/Scenes, then press Play.", "Nice");
    }

    private static void CreateLighting()
    {
        GameObject lightObject = new("Moon Key Light");
        Light light = lightObject.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 0.65f;
        lightObject.transform.rotation = Quaternion.Euler(50f, -35f, 0f);

        RenderSettings.ambientLight = new Color(0.08f, 0.09f, 0.11f);
    }

    private static PlayerController CreatePlayer(Transform parent, Transform spawn)
    {
        GameObject playerObject = new("Player");
        playerObject.transform.SetParent(parent);
        playerObject.transform.SetPositionAndRotation(spawn.position, spawn.rotation);
        CharacterController character = playerObject.AddComponent<CharacterController>();
        character.height = 1.8f;
        character.radius = 0.35f;
        character.center = new Vector3(0f, 0.9f, 0f);

        Inventory inventory = playerObject.AddComponent<Inventory>();
        PlayerController controller = playerObject.AddComponent<PlayerController>();
        playerObject.AddComponent<FlashlightToggle>();

        GameObject cameraObject = new("Player Camera");
        cameraObject.transform.SetParent(playerObject.transform);
        cameraObject.transform.localPosition = new Vector3(0f, 1.62f, 0f);
        Camera camera = cameraObject.AddComponent<Camera>();
        camera.nearClipPlane = 0.05f;
        AudioListener listener = cameraObject.AddComponent<AudioListener>();
        _ = listener;

        GameObject holdSocket = new("Hold Socket");
        holdSocket.transform.SetParent(cameraObject.transform);
        holdSocket.transform.localPosition = new Vector3(0.45f, -0.35f, 0.75f);

        GameObject lightObject = new("Flashlight");
        lightObject.transform.SetParent(cameraObject.transform);
        lightObject.transform.localPosition = Vector3.zero;
        Light flashlight = lightObject.AddComponent<Light>();
        flashlight.type = LightType.Spot;
        flashlight.range = 14f;
        flashlight.spotAngle = 52f;
        flashlight.intensity = 2.5f;

        Set(controller, "playerCamera", camera);
        Set(inventory, "holdSocket", holdSocket.transform);
        Set(playerObject.GetComponent<FlashlightToggle>(), "flashlight", flashlight);
        return controller;
    }

    private static GrannyAI CreateGranny(Transform parent, Transform spawn, PlayerController player, Material mat)
    {
        GameObject grannyObject = CreateCube(parent, "Antagonist", spawn.position + Vector3.up, new Vector3(0.75f, 2f, 0.75f), mat, true);
        grannyObject.transform.rotation = spawn.rotation;
        NavMeshAgent agent = grannyObject.AddComponent<NavMeshAgent>();
        agent.speed = 3.7f;
        agent.angularSpeed = 360f;
        agent.acceleration = 12f;

        GameObject eye = new("Eye Point");
        eye.transform.SetParent(grannyObject.transform);
        eye.transform.localPosition = new Vector3(0f, 0.65f, 0f);

        GrannyAI ai = grannyObject.AddComponent<GrannyAI>();
        Set(ai, "player", player);
        Set(ai, "eyePoint", eye.transform);
        return ai;
    }

    private static void CreateItemSpawner(Transform parent, Material mat)
    {
        GameObject spawnerObject = new("Random Item Spawner");
        spawnerObject.transform.SetParent(parent);
        RandomItemSpawner spawner = spawnerObject.AddComponent<RandomItemSpawner>();

        ItemPickup key = CreateItemPrefab("Padlock Key", ItemType.PadlockKey, PrimitiveType.Capsule, mat);
        ItemPickup hammer = CreateItemPrefab("Hammer", ItemType.Hammer, PrimitiveType.Cube, mat);
        ItemPickup pliers = CreateItemPrefab("Pliers", ItemType.Pliers, PrimitiveType.Cylinder, mat);

        Transform[] points =
        {
            Marker(spawnerObject.transform, "Spawn Bedroom Shelf", new Vector3(-7.8f, 1.1f, 2.2f), Quaternion.identity),
            Marker(spawnerObject.transform, "Spawn Kitchen Counter", new Vector3(7.5f, 1.1f, 3.8f), Quaternion.identity),
            Marker(spawnerObject.transform, "Spawn Basement Box", new Vector3(-1.7f, -2.25f, -4.6f), Quaternion.identity),
            Marker(spawnerObject.transform, "Spawn Attic Crate", new Vector3(2.4f, 4.0f, -4.1f), Quaternion.identity),
            Marker(spawnerObject.transform, "Spawn Passage", new Vector3(-3.2f, 0.7f, -2.8f), Quaternion.identity)
        };

        Set(spawner, "itemPrefabs", new[] { key, hammer, pliers });
        Set(spawner, "spawnPoints", points);
    }

    private static ItemPickup CreateItemPrefab(string label, ItemType type, PrimitiveType primitive, Material mat)
    {
        GameObject item = GameObject.CreatePrimitive(primitive);
        item.name = label;
        item.transform.localScale = new Vector3(0.35f, 0.18f, 0.35f);
        item.GetComponent<Renderer>().sharedMaterial = mat;
        Rigidbody body = item.AddComponent<Rigidbody>();
        body.mass = 0.5f;
        ItemPickup pickup = item.AddComponent<ItemPickup>();
        Set(pickup, "itemType", type);
        Set(pickup, "displayName", label);
        item.SetActive(false);
        return pickup;
    }

    private static DoorLock CreateDoorLock(Transform parent, string name, Vector3 position, ItemType required, string label, Material mat)
    {
        GameObject visual = CreateCube(parent, name, position, new Vector3(0.75f, 0.2f, 0.2f), mat, true);
        DoorLock doorLock = visual.AddComponent<DoorLock>();
        Set(doorLock, "requiredItem", required);
        Set(doorLock, "lockedLabel", label);
        Set(doorLock, "obstacleVisual", visual);
        Set(doorLock, "blockingCollider", visual.GetComponent<Collider>());
        return doorLock;
    }

    private static FrontDoorEscape CreateEscapeDoor(Transform parent, Vector3 position, DoorLock[] locks, Material mat)
    {
        GameObject door = CreateCube(parent, "Front Door Escape", position, new Vector3(2f, 2.2f, 0.18f), mat, true);
        FrontDoorEscape escape = door.AddComponent<FrontDoorEscape>();
        Set(escape, "locks", locks);
        return escape;
    }

    private static void CreateHidingSpot(Transform parent, string name, Vector3 position, Material mat)
    {
        GameObject spot = CreateCube(parent, name, position, new Vector3(1.6f, 0.7f, 1f), mat, true);
        HidingSpot hidingSpot = spot.AddComponent<HidingSpot>();
        Transform hide = Marker(spot.transform, "Hide Point", position + new Vector3(0f, 0.45f, 0f), Quaternion.identity);
        Transform exit = Marker(spot.transform, "Exit Point", position + new Vector3(0f, 0f, -1.35f), Quaternion.identity);
        Set(hidingSpot, "hidePoint", hide);
        Set(hidingSpot, "exitPoint", exit);
    }

    private static void CreateCreakyBoard(Transform parent, string name, Vector3 position, Material mat)
    {
        GameObject board = CreateCube(parent, name, position, new Vector3(1.8f, 0.05f, 1.1f), mat, true);
        board.GetComponent<Collider>().isTrigger = true;
        board.AddComponent<CreakyFloorboard>();
    }

    private static void CreateUI(Transform parent)
    {
        GameObject canvasObject = new("HUD Canvas");
        canvasObject.transform.SetParent(parent);
        Canvas canvas = canvasObject.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvasObject.AddComponent<CanvasScaler>().uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        canvasObject.AddComponent<GraphicRaycaster>();
        UIController ui = canvasObject.AddComponent<UIController>();

        Text prompt = Text(canvasObject.transform, "Prompt", new Vector2(0.5f, 0.17f), new Vector2(520f, 50f), 24, TextAnchor.MiddleCenter);
        Text inventory = Text(canvasObject.transform, "Inventory", new Vector2(0.04f, 0.94f), new Vector2(320f, 36f), 18, TextAnchor.MiddleLeft);
        Text day = Text(canvasObject.transform, "Day", new Vector2(0.04f, 0.89f), new Vector2(220f, 36f), 18, TextAnchor.MiddleLeft);
        Text message = Text(canvasObject.transform, "Message", new Vector2(0.5f, 0.84f), new Vector2(420f, 42f), 22, TextAnchor.MiddleCenter);
        Text practice = Text(canvasObject.transform, "Practice", new Vector2(0.86f, 0.94f), new Vector2(240f, 36f), 18, TextAnchor.MiddleRight);

        GameObject endPanel = new("End Panel");
        endPanel.transform.SetParent(canvasObject.transform);
        Image image = endPanel.AddComponent<Image>();
        image.color = new Color(0f, 0f, 0f, 0.72f);
        RectTransform endRect = endPanel.GetComponent<RectTransform>();
        endRect.anchorMin = Vector2.zero;
        endRect.anchorMax = Vector2.one;
        endRect.offsetMin = Vector2.zero;
        endRect.offsetMax = Vector2.zero;
        Text end = Text(endPanel.transform, "End Text", new Vector2(0.5f, 0.5f), new Vector2(500f, 80f), 42, TextAnchor.MiddleCenter);
        endPanel.SetActive(false);

        Set(ui, "promptText", prompt);
        Set(ui, "inventoryText", inventory);
        Set(ui, "dayText", day);
        Set(ui, "messageText", message);
        Set(ui, "practiceText", practice);
        Set(ui, "endPanel", endPanel);
        Set(ui, "endText", end);
    }

    private static Text Text(Transform parent, string name, Vector2 anchor, Vector2 size, int fontSize, TextAnchor alignment)
    {
        GameObject textObject = new(name);
        textObject.transform.SetParent(parent);
        Text text = textObject.AddComponent<Text>();
        text.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf") ?? Resources.GetBuiltinResource<Font>("Arial.ttf");
        text.fontSize = fontSize;
        text.alignment = alignment;
        text.color = Color.white;
        RectTransform rect = text.GetComponent<RectTransform>();
        rect.anchorMin = anchor;
        rect.anchorMax = anchor;
        rect.sizeDelta = size;
        rect.anchoredPosition = Vector2.zero;
        return text;
    }

    private static void CreateRoom(Transform parent, string name, Vector3 center, Vector2 size, Material floorMat, Material wallMat, IReadOnlyCollection<string> openings)
    {
        GameObject room = new(name);
        room.transform.SetParent(parent);
        CreateCube(room.transform, "Floor", center, new Vector3(size.x, 0.1f, size.y), floorMat, false);
        CreateWall(room.transform, "North Wall", center + new Vector3(0f, 1.5f, size.y * 0.5f), new Vector3(size.x, 3f, 0.25f), wallMat, openings.Contains("N"));
        CreateWall(room.transform, "South Wall", center + new Vector3(0f, 1.5f, -size.y * 0.5f), new Vector3(size.x, 3f, 0.25f), wallMat, openings.Contains("S"));
        CreateWall(room.transform, "East Wall", center + new Vector3(size.x * 0.5f, 1.5f, 0f), new Vector3(0.25f, 3f, size.y), wallMat, openings.Contains("E"));
        CreateWall(room.transform, "West Wall", center + new Vector3(-size.x * 0.5f, 1.5f, 0f), new Vector3(0.25f, 3f, size.y), wallMat, openings.Contains("W"));
    }

    private static void CreateWall(Transform parent, string name, Vector3 position, Vector3 scale, Material mat, bool opening)
    {
        if (!opening)
        {
            CreateCube(parent, name, position, scale, mat, true);
            return;
        }

        if (scale.x > scale.z)
        {
            CreateCube(parent, $"{name} Left", position + new Vector3(-scale.x * 0.38f, 0f, 0f), new Vector3(scale.x * 0.24f, scale.y, scale.z), mat, true);
            CreateCube(parent, $"{name} Right", position + new Vector3(scale.x * 0.38f, 0f, 0f), new Vector3(scale.x * 0.24f, scale.y, scale.z), mat, true);
        }
        else
        {
            CreateCube(parent, $"{name} Left", position + new Vector3(0f, 0f, -scale.z * 0.38f), new Vector3(scale.x, scale.y, scale.z * 0.24f), mat, true);
            CreateCube(parent, $"{name} Right", position + new Vector3(0f, 0f, scale.z * 0.38f), new Vector3(scale.x, scale.y, scale.z * 0.24f), mat, true);
        }
    }

    private static void CreateRamp(Transform parent, string name, Vector3 position, Vector3 scale, Vector3 rotation, Material mat)
    {
        GameObject ramp = CreateCube(parent, name, position, scale, mat, false);
        ramp.transform.rotation = Quaternion.Euler(rotation);
    }

    private static GameObject CreateCube(Transform parent, string name, Vector3 position, Vector3 scale, Material mat, bool collider)
    {
        GameObject cube = GameObject.CreatePrimitive(PrimitiveType.Cube);
        cube.name = name;
        cube.transform.SetParent(parent);
        cube.transform.position = position;
        cube.transform.localScale = scale;
        cube.GetComponent<Renderer>().sharedMaterial = mat;
        if (!collider)
        {
            Object.DestroyImmediate(cube.GetComponent<Collider>());
        }

        return cube;
    }

    private static Transform Marker(Transform parent, string name, Vector3 position, Quaternion rotation)
    {
        GameObject marker = new(name);
        marker.transform.SetParent(parent);
        marker.transform.SetPositionAndRotation(position, rotation);
        return marker.transform;
    }

    private static Material Material(string name, Color color)
    {
        Material material = new(Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard"));
        material.name = name;
        material.color = color;
        return material;
    }

    private static void Set<T>(Object target, string fieldName, T value)
    {
        FieldInfo field = target.GetType().GetField(fieldName, BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);
        if (field == null)
        {
            Debug.LogWarning($"Missing field {fieldName} on {target.name}");
            return;
        }

        field.SetValue(target, value);
        EditorUtility.SetDirty(target);
    }
}
