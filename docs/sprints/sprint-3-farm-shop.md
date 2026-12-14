# Sprint 3: Farm & Shop

## Goal
Implement the virtual mealworm farm and shop screens with currency system, inventory management, and farm interactions.

## Stories
- US-FARM-01: View virtual mealworm farm
- US-FARM-02: See mealworm batches at lifecycle stages
- US-FARM-03: See farm health score and level
- US-FARM-04: Apply items from inventory to farm
- US-SHOP-01: Browse shop items
- US-SHOP-02: Purchase items with coins
- US-SHOP-03: See coin balance
- US-SHOP-04: Purchased items in inventory

## Tasks

### 1. Farm Screen
- [ ] Display farm name, level, and health score
- [ ] Show mealworm batches with lifecycle stage indicators (egg, larva, pupa, beetle)
- [ ] Batch count and health display
- [ ] Visual representation of farm status

### 2. Shop Screen
- [ ] Display grid/list of available shop items
- [ ] Item cards with name, description, and coin cost
- [ ] Purchase button with coin balance check
- [ ] Coin balance display in header

### 3. Currency System
- [ ] Award coins for completing lessons and quizzes
- [ ] Deduct coins on shop purchase
- [ ] Persist coin balance in Firebase or AsyncStorage
- [ ] Show coin balance across relevant screens

### 4. Inventory Management
- [ ] Track purchased items with quantities
- [ ] Display inventory on farm screen
- [ ] Apply items to farm (feed mealworms, upgrade housing)
- [ ] Remove consumed items from inventory

### 5. Farm Data Model
- [ ] Initialize farm on user registration
- [ ] Store farm state in Firebase (name, level, health, batches)
- [ ] Update farm state when items are applied

## Definition of Done
- Farm screen shows farm status with mealworm batches
- Shop displays items with prices and allows purchase
- Currency earned from learning, spent in shop
- Inventory tracks purchased items
- Items can be applied to farm
