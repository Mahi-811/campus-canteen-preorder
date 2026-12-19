# Google Sheets Schema

Exact tab names and header rows expected by `backend/Code.gs` (matches SRS section B6):

| Tab Name | Columns |
| --- | --- |
| `Users` | `user_id`, `name`, `contact`, `created_at` |
| `Menu` | `item_id`, `name`, `category`, `price`, `available` |
| `Slots` | `slot_id`, `start_time`, `end_time`, `capacity`, `label` |
| `Orders` | `order_id`, `user_id`, `slot_id`, `status`, `payment_mode`, `total`, `created_at` |
| `Order_Items` | `order_id`, `item_id`, `quantity`, `unit_price` |
| `Feedback` | `order_id`, `rating`, `comment`, `submitted_at` |
| `Wait_Times` | `sample_id`, `phase`, `sample_date`, `slot_id`, `wait_minutes`, `notes` |
| `Survey` | `response_id`, `year_group`, `peak_break`, `typical_wait_min`, `would_use_preorder`, `top_pain_point`, `submitted_at` |

## Privacy Rule Before Publishing

When exporting tabs from Google Sheets to publish in `data/`, delete the raw `name` and `contact` columns from `Users` and replace them with anonymized IDs (`Student 01`, `anon-u001`). Never commit student phone numbers or emails.
